package usecase_test

import (
	"context"
	"errors"
	"testing"
	"time"

	"auth-service/internal/domain"
	"auth-service/internal/repository"
	"auth-service/internal/shared/auth"
	"auth-service/internal/usecase"
)

func TestExternalAuthAndSellerSubRoleFlow(t *testing.T) {
	ctx := context.Background()
	repo := repository.NewMemoryUserRepository()
	uc := usecase.NewAuthUsecase(repo, "test-public-secret", time.Hour)

	// 1. Register always starts as BUYER.
	regRes, err := uc.Register(ctx, usecase.RegisterInput{
		Name:     "Ayu Buyer",
		Email:    "ayu@nusamart.id",
		Password: "Password@2026!",
	})
	if err != nil {
		t.Fatalf("register failed: %v", err)
	}
	if regRes.User.Role != domain.RoleBuyer {
		t.Fatalf("expected BUYER role, got %s", regRes.User.Role)
	}
	claims, err := auth.VerifyToken(regRes.AccessToken, "test-public-secret")
	if err != nil {
		t.Fatalf("verify public token failed: %v", err)
	}
	if claims.Audience != auth.PublicAudience || claims.ShopID != "" {
		t.Fatalf("unexpected buyer claims: %+v", claims)
	}

	// 2. Seeded seller sub-role accounts share shp_01 with distinct sub-roles & permissions.
	catalogLogin, err := uc.Login(ctx, "catalog.seller@nusamart.id", "NusaMart@2026!")
	if err != nil {
		t.Fatalf("catalog seller login failed: %v", err)
	}
	if catalogLogin.User.ActiveShopID != "shp_01" || catalogLogin.User.ActiveShopRole != domain.ShopRoleCatalogAdmin {
		t.Fatalf("unexpected catalog seller shop context: %+v", catalogLogin.User)
	}

	// Non-owner (Catalog Admin) cannot add members to shp_01.
	_, err = uc.AddShopMember(ctx, usecase.AddShopMemberInput{
		ShopID:      "shp_01",
		ActorUserID: catalogLogin.User.ID,
		MemberEmail: "ayu@nusamart.id",
		Role:        domain.ShopRoleChatAdmin,
	})
	if !errors.Is(err, domain.ErrShopForbidden) {
		t.Fatalf("expected ErrShopForbidden for catalog admin adding member, got %v", err)
	}

	// 3. Shop Owner can add Ayu as SELLER_CHAT_ADMIN.
	ownerLogin, err := uc.Login(ctx, "seller@nusamart.id", "NusaMart@2026!")
	if err != nil {
		t.Fatalf("owner login failed: %v", err)
	}
	added, err := uc.AddShopMember(ctx, usecase.AddShopMemberInput{
		ShopID:      "shp_01",
		ActorUserID: ownerLogin.User.ID,
		MemberEmail: "ayu@nusamart.id",
		Role:        domain.ShopRoleChatAdmin,
	})
	if err != nil {
		t.Fatalf("owner add member failed: %v", err)
	}
	if added.Role != domain.ShopRoleChatAdmin {
		t.Fatalf("expected SELLER_CHAT_ADMIN, got %s", added.Role)
	}

	// 4. Ayu opens her own shop and switches between shops.
	ownShopRes, err := uc.OpenShop(ctx, usecase.OpenShopInput{
		UserID:   regRes.User.ID,
		ShopName: "Ayu Craft",
		ShopCity: "Bandung",
		Tier:     domain.ShopTierRegular,
	})
	if err != nil {
		t.Fatalf("open shop failed: %v", err)
	}
	if ownShopRes.User.ActiveShopRole != domain.ShopRoleOwner {
		t.Fatalf("expected SELLER_OWNER on own shop, got %s", ownShopRes.User.ActiveShopRole)
	}
	if len(ownShopRes.User.ShopMemberships) != 2 {
		t.Fatalf("expected 2 shop memberships, got %d", len(ownShopRes.User.ShopMemberships))
	}

	switched, err := uc.SwitchShop(ctx, regRes.User.ID, "shp_01")
	if err != nil {
		t.Fatalf("switch shop failed: %v", err)
	}
	if switched.User.ActiveShopID != "shp_01" || switched.User.ActiveShopRole != domain.ShopRoleChatAdmin {
		t.Fatalf("unexpected switched shop context: %+v", switched.User)
	}

	// 5. Last shop owner cannot be demoted.
	ownerMembers, _ := uc.ListShopMembers(ctx, ownerLogin.User.ID, "shp_01")
	var ownerMemberID string
	for _, m := range ownerMembers {
		if m.UserID == ownerLogin.User.ID {
			ownerMemberID = m.ID
		}
	}
	_, err = uc.UpdateShopMember(ctx, usecase.UpdateShopMemberInput{
		ShopID:      "shp_01",
		ActorUserID: ownerLogin.User.ID,
		MemberID:    ownerMemberID,
		Role:        domain.ShopRoleCatalogAdmin,
	})
	if !errors.Is(err, domain.ErrLastShopOwner) {
		t.Fatalf("expected ErrLastShopOwner, got %v", err)
	}

	// 6. Fraud & Risk freezing an account blocks subsequent login.
	if _, err := uc.SetUserStatus(ctx, regRes.User.ID, domain.AccountStatusFrozen); err != nil {
		t.Fatalf("freeze user failed: %v", err)
	}
	if _, err := uc.Login(ctx, "ayu@nusamart.id", "Password@2026!"); !errors.Is(err, domain.ErrAccountFrozen) {
		t.Fatalf("expected ErrAccountFrozen on login, got %v", err)
	}
}
