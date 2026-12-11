import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Bell, CreditCard, MapPin, Plus, Store, Trash2, User as UserIcon } from "lucide-react";
import type { User } from "../../domain/types";
import {
  getProfileCompleteness,
  type BuyerAddress,
  type BuyerProfileData,
} from "../../utils/buyerProfile";
import { Badge, Button, Card, Input } from "../../components/ui/primitives";

interface ProfileViewProps {
  user: User;
  profile: BuyerProfileData;
  onSaveProfile: (next: BuyerProfileData, message?: string) => void;
}

type SectionKey = "bio" | "addresses" | "bank" | "notifications";

const PROVINCES = [
  "DKI Jakarta",
  "Jawa Barat",
  "Banten",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Sumatera Utara",
  "Sulawesi Selatan",
  "Kalimantan Timur",
];

const BANKS = [
  "BCA",
  "Bank Mandiri",
  "BNI",
  "BRI",
  "BSI",
  "CIMB Niaga",
  "SeaBank",
  "GoPay",
  "OVO",
];

export function ProfileView({ user, profile, onSaveProfile }: ProfileViewProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const section = (searchParams.get("section") as SectionKey) || "bio";

  // Biodata form state
  const [fullName, setFullName] = useState(profile.fullName);
  const [username, setUsername] = useState(profile.username);
  const [phone, setPhone] = useState(profile.phone);
  const [birthDate, setBirthDate] = useState(profile.birthDate);
  const [gender, setGender] = useState<BuyerProfileData["gender"]>(profile.gender);
  const [bio, setBio] = useState(profile.bio);

  // Address form state
  const [showAddAddr, setShowAddAddr] = useState(profile.addresses.length === 0);
  const [addrLabel, setAddrLabel] = useState("Rumah");
  const [addrRecipient, setAddrRecipient] = useState(profile.fullName || user.name);
  const [addrPhone, setAddrPhone] = useState(profile.phone);
  const [addrProvince, setAddrProvince] = useState("DKI Jakarta");
  const [addrCity, setAddrCity] = useState("");
  const [addrDistrict, setAddrDistrict] = useState("");
  const [addrPostal, setAddrPostal] = useState("");
  const [addrDetail, setAddrDetail] = useState("");
  const [addrNote, setAddrNote] = useState("");

  // Bank form state
  const [bankName, setBankName] = useState(profile.bank.bankName);
  const [accountNumber, setAccountNumber] = useState(profile.bank.accountNumber);
  const [accountHolder, setAccountHolder] = useState(profile.bank.accountHolder || profile.fullName || user.name);

  const completeness = getProfileCompleteness(profile);

  const initials = (profile.fullName || user.name)
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

  const setSection = (s: SectionKey) => setSearchParams(s === "bio" ? {} : { section: s });

  const handleSaveBio = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(
      {
        ...profile,
        fullName: fullName.trim() || user.name,
        username: username.trim(),
        phone: phone.trim(),
        birthDate,
        gender,
        bio: bio.trim(),
      },
      "Biodata diri berhasil disimpan."
    );
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLabel.trim() || !addrCity.trim() || !addrDetail.trim()) return;
    const nextAddress: BuyerAddress = {
      id: "addr_" + Date.now(),
      label: addrLabel.trim(),
      recipient: addrRecipient.trim() || profile.fullName || user.name,
      phone: addrPhone.trim() || profile.phone,
      province: addrProvince,
      city: addrCity.trim(),
      district: addrDistrict.trim(),
      postalCode: addrPostal.trim(),
      detail: addrDetail.trim(),
      courierNote: addrNote.trim(),
      isPrimary: profile.addresses.length === 0,
    };
    onSaveProfile(
      { ...profile, addresses: [...profile.addresses, nextAddress] },
      `Alamat "${nextAddress.label}" ditambahkan.`
    );
    setAddrCity("");
    setAddrDistrict("");
    setAddrPostal("");
    setAddrDetail("");
    setAddrNote("");
    setShowAddAddr(false);
  };

  const handleSetPrimary = (id: string) => {
    const nextAddresses = profile.addresses.map((a) => ({ ...a, isPrimary: a.id === id }));
    onSaveProfile({ ...profile, addresses: nextAddresses }, "Alamat utama diperbarui.");
  };

  const handleDeleteAddress = (id: string) => {
    const remaining = profile.addresses.filter((a) => a.id !== id);
    if (remaining.length > 0 && !remaining.some((a) => a.isPrimary)) {
      remaining[0] = { ...remaining[0], isPrimary: true };
    }
    onSaveProfile({ ...profile, addresses: remaining }, "Alamat dihapus.");
  };

  const handleSaveBank = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(
      {
        ...profile,
        bank: {
          bankName,
          accountNumber: accountNumber.trim(),
          accountHolder: accountHolder.trim(),
        },
      },
      "Rekening bank berhasil disimpan."
    );
  };

  const toggleNotif = (key: "notifOrder" | "notifShipment" | "notifPromo") => {
    onSaveProfile({ ...profile, [key]: !profile[key] }, "Preferensi notifikasi diperbarui.");
  };

  return (
    <section className="space-y-5">
      {/* Completeness banner only when incomplete */}
      {completeness.done < completeness.total && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs">
          <div className="space-y-0.5">
            <div className="font-semibold text-[#92400E]">
              Lengkapi profil Anda ({completeness.done}/{completeness.total})
            </div>
            <div className="text-[#B45309]">
              Belum diisi: {completeness.missing.join(", ")}
            </div>
          </div>
          <div className="h-1.5 w-32 overflow-hidden rounded-full bg-[#FDE68A]">
            <div
              className="h-full rounded-full bg-[#D97706]"
              style={{ width: `${Math.round((completeness.done / completeness.total) * 100)}%` }}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Account Navigation */}
        <aside className="lg:col-span-3 space-y-4">
          <Card className="p-4 space-y-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#111827] text-sm font-bold text-white">
                {initials || "U"}
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold text-[#111827]">{profile.fullName || user.name}</h1>
                <p className="truncate text-[11px] text-[#6B7280]">{user.email}</p>
              </div>
            </div>

            <nav aria-label="Pengaturan profil" className="space-y-1 border-t border-[#F3F4F6] pt-3 text-xs">
              {(
                [
                  { id: "bio", icon: UserIcon, label: "Biodata Diri" },
                  { id: "addresses", icon: MapPin, label: `Daftar Alamat (${profile.addresses.length})` },
                  { id: "bank", icon: CreditCard, label: "Rekening Bank" },
                  { id: "notifications", icon: Bell, label: "Notifikasi" },
                ] as const
              ).map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSection(id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 font-semibold transition-colors ${
                    section === id
                      ? "bg-[#EBFBF3] text-[#008A48]"
                      : "text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </Card>

          <Card className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EBFBF3] text-[#008A48]">
                <Store className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-[#111827]">
                  {user.role === "SELLER" ? user.shop_name || "Toko Saya" : "Buka Toko"}
                </div>
                <div className="truncate text-[11px] text-[#6B7280]">
                  {user.role === "SELLER" ? "Seller Center" : "Mulai berjualan"}
                </div>
              </div>
            </div>
            <Button
              size="sm"
              variant={user.role === "SELLER" ? "primary" : "outline"}
              onClick={() => navigate(user.role === "SELLER" ? "/seller" : "/open-shop")}
            >
              {user.role === "SELLER" ? "Kelola" : "Daftar"}
            </Button>
          </Card>
        </aside>

        {/* Right Main Content */}
        <div className="lg:col-span-9">
          {section === "bio" && (
            <Card className="p-6 space-y-5">
              <div className="border-b border-[#F3F4F6] pb-3">
                <h2 className="text-base font-bold text-[#111827]">Biodata Diri</h2>
              </div>

              <form onSubmit={handleSaveBio} className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <label htmlFor="prof-name" className="mb-1.5 block font-semibold text-[#374151]">
                    Nama Lengkap
                  </label>
                  <Input
                    id="prof-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama sesuai identitas"
                  />
                </div>
                <div>
                  <label htmlFor="prof-username" className="mb-1.5 block font-semibold text-[#374151]">
                    Username
                  </label>
                  <Input
                    id="prof-username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="username"
                  />
                </div>
                <div>
                  <label htmlFor="prof-email" className="mb-1.5 block font-semibold text-[#374151]">
                    Email
                  </label>
                  <Input id="prof-email" value={user.email} disabled />
                </div>
                <div>
                  <label htmlFor="prof-phone" className="mb-1.5 block font-semibold text-[#374151]">
                    Nomor HP / WhatsApp
                  </label>
                  <Input
                    id="prof-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                  />
                </div>
                <div>
                  <label htmlFor="prof-dob" className="mb-1.5 block font-semibold text-[#374151]">
                    Tanggal Lahir
                  </label>
                  <Input
                    id="prof-dob"
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="prof-gender" className="mb-1.5 block font-semibold text-[#374151]">
                    Jenis Kelamin
                  </label>
                  <select
                    id="prof-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as BuyerProfileData["gender"])}
                    className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#111827] focus:border-[#00AA5B] focus:outline-none"
                  >
                    <option value="">Pilih jenis kelamin</option>
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="prof-bio" className="mb-1.5 block font-semibold text-[#374151]">
                    Bio Singkat
                  </label>
                  <textarea
                    id="prof-bio"
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Catatan singkat atau preferensi akun (opsional)"
                    className="w-full rounded-lg border border-[#D0D5DD] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#98A2B3] focus:border-[#00AA5B] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end pt-2">
                  <Button type="submit" size="sm">
                    Simpan Biodata
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {section === "addresses" && (
            <Card className="p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#F3F4F6] pb-3">
                <h2 className="text-base font-bold text-[#111827]">Daftar Alamat Pengiriman</h2>
                <Button size="sm" variant={showAddAddr ? "outline" : "primary"} onClick={() => setShowAddAddr((v) => !v)}>
                  {!showAddAddr && <Plus className="h-3.5 w-3.5" />}
                  {showAddAddr ? "Tutup" : "Tambah Alamat"}
                </Button>
              </div>

              {showAddAddr && (
                <form
                  onSubmit={handleAddAddress}
                  className="grid grid-cols-1 gap-3.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 sm:grid-cols-2 text-xs"
                >
                  <div>
                    <label htmlFor="addr-label" className="mb-1 block font-semibold text-[#374151]">
                      Label Alamat
                    </label>
                    <Input
                      id="addr-label"
                      required
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="Rumah / Kantor / Kos"
                    />
                  </div>
                  <div>
                    <label htmlFor="addr-recipient" className="mb-1 block font-semibold text-[#374151]">
                      Nama Penerima
                    </label>
                    <Input
                      id="addr-recipient"
                      required
                      value={addrRecipient}
                      onChange={(e) => setAddrRecipient(e.target.value)}
                      placeholder="Nama penerima paket"
                    />
                  </div>
                  <div>
                    <label htmlFor="addr-phone" className="mb-1 block font-semibold text-[#374151]">
                      Nomor HP Penerima
                    </label>
                    <Input
                      id="addr-phone"
                      required
                      type="tel"
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      placeholder="0812-xxxx-xxxx"
                    />
                  </div>
                  <div>
                    <label htmlFor="addr-prov" className="mb-1 block font-semibold text-[#374151]">
                      Provinsi
                    </label>
                    <select
                      id="addr-prov"
                      value={addrProvince}
                      onChange={(e) => setAddrProvince(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#111827] focus:border-[#00AA5B] focus:outline-none"
                    >
                      {PROVINCES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="addr-city" className="mb-1 block font-semibold text-[#374151]">
                      Kota / Kabupaten
                    </label>
                    <Input
                      id="addr-city"
                      required
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      placeholder="Contoh: Jakarta Selatan"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="addr-dist" className="mb-1 block font-semibold text-[#374151]">
                        Kecamatan
                      </label>
                      <Input
                        id="addr-dist"
                        required
                        value={addrDistrict}
                        onChange={(e) => setAddrDistrict(e.target.value)}
                        placeholder="Kebayoran Baru"
                      />
                    </div>
                    <div>
                      <label htmlFor="addr-zip" className="mb-1 block font-semibold text-[#374151]">
                        Kode Pos
                      </label>
                      <Input
                        id="addr-zip"
                        required
                        value={addrPostal}
                        onChange={(e) => setAddrPostal(e.target.value)}
                        placeholder="12730"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="addr-detail" className="mb-1 block font-semibold text-[#374151]">
                      Alamat Lengkap (Jalan, No. Rumah, RT/RW)
                    </label>
                    <Input
                      id="addr-detail"
                      required
                      value={addrDetail}
                      onChange={(e) => setAddrDetail(e.target.value)}
                      placeholder="Jl. Kemang Raya No. 42, RT 04/RW 02"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="addr-note" className="mb-1 block font-semibold text-[#374151]">
                      Catatan Kurir (Patokan)
                    </label>
                    <Input
                      id="addr-note"
                      value={addrNote}
                      onChange={(e) => setAddrNote(e.target.value)}
                      placeholder="Contoh: Rumah pagar hitam sebelah apotek"
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
                    {profile.addresses.length > 0 && (
                      <Button size="sm" variant="outline" onClick={() => setShowAddAddr(false)}>
                        Batal
                      </Button>
                    )}
                    <Button type="submit" size="sm">
                      Simpan Alamat
                    </Button>
                  </div>
                </form>
              )}

              {profile.addresses.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#6B7280]">
                  Belum ada alamat pengiriman tersimpan. Tambahkan alamat utama di atas.
                </p>
              ) : (
                <div className="space-y-3">
                  {profile.addresses.map((a) => (
                    <div
                      key={a.id}
                      className={`rounded-xl border p-4 text-xs ${
                        a.isPrimary ? "border-[#00AA5B] bg-[#EBFBF3]/40" : "border-[#E5E7EB]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#111827]">{a.label}</span>
                          {a.isPrimary && <Badge variant="success">Utama</Badge>}
                        </div>
                        <div className="flex items-center gap-3">
                          {!a.isPrimary && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimary(a.id)}
                              className="font-semibold text-[#008A48] hover:underline"
                            >
                              Jadikan Utama
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(a.id)}
                            aria-label={`Hapus alamat ${a.label}`}
                            className="text-[#6B7280] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-1.5 font-semibold text-[#111827]">
                        {a.recipient} <span className="font-normal text-[#6B7280]">· {a.phone}</span>
                      </div>
                      <p className="mt-0.5 text-[#374151]">
                        {a.detail}
                        {a.district ? `, Kec. ${a.district}` : ""}, {a.city}, {a.province} {a.postalCode}
                      </p>
                      {a.courierNote && <p className="mt-1 text-[11px] text-[#6B7280]">Patokan: {a.courierNote}</p>}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {section === "bank" && (
            <Card className="p-6 space-y-5">
              <div className="border-b border-[#F3F4F6] pb-3">
                <h2 className="text-base font-bold text-[#111827]">Rekening Bank untuk Refund</h2>
              </div>
              <form onSubmit={handleSaveBank} className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <label htmlFor="bank-name" className="mb-1.5 block font-semibold text-[#374151]">
                    Bank / E-Wallet
                  </label>
                  <select
                    id="bank-name"
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#111827] focus:border-[#00AA5B] focus:outline-none"
                  >
                    <option value="">Pilih bank</option>
                    {BANKS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="bank-num" className="mb-1.5 block font-semibold text-[#374151]">
                    Nomor Rekening / Akun
                  </label>
                  <Input
                    id="bank-num"
                    required
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="Contoh: 5270123456"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="bank-holder" className="mb-1.5 block font-semibold text-[#374151]">
                    Nama Pemilik Rekening
                  </label>
                  <Input
                    id="bank-holder"
                    required
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    placeholder="Sesuai buku tabungan"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end pt-2">
                  <Button type="submit" size="sm">
                    Simpan Rekening
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {section === "notifications" && (
            <Card className="p-6 space-y-4">
              <div className="border-b border-[#F3F4F6] pb-3">
                <h2 className="text-base font-bold text-[#111827]">Preferensi Notifikasi</h2>
              </div>
              <div className="divide-y divide-[#F3F4F6] text-xs">
                {(
                  [
                    ["notifOrder", "Status Transaksi", "Pembayaran dikonfirmasi, pesanan diproses, atau dibatalkan"],
                    ["notifShipment", "Pengiriman & Resi", "Nomor resi terbit, kurir berangkat, hingga paket tiba"],
                    ["notifPromo", "Voucher & Promo", "Voucher baru dan potongan harga dari toko favorit"],
                  ] as const
                ).map(([key, title, desc]) => (
                  <div key={key} className="flex items-center justify-between gap-4 py-3.5">
                    <div>
                      <div className="font-semibold text-[#111827]">{title}</div>
                      <div className="text-[#6B7280]">{desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={profile[key]}
                      onChange={() => toggleNotif(key)}
                      aria-label={title}
                      className="h-4 w-4 accent-[#00AA5B]"
                    />
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}
