package audit

import (
	"bytes"
	"encoding/json"
	"log"
	"net/http"
	"time"
)

type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (s *statusRecorder) WriteHeader(code int) {
	s.status = code
	s.ResponseWriter.WriteHeader(code)
}

// Recorder ships every successful mutating request to internal-iam-service as an audit entry.
// Reads (GET) are not recorded to keep the trail focused on actions that change data.
type Recorder struct {
	iamURL string
	client *http.Client
}

func NewRecorder(iamURL string) *Recorder {
	return &Recorder{iamURL: iamURL, client: &http.Client{Timeout: 3 * time.Second}}
}

func (a *Recorder) Wrap(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		rec := &statusRecorder{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(rec, r)

		if r.Method == http.MethodGet || rec.status >= 400 {
			return
		}
		entry := map[string]interface{}{
			"actor_id":   r.Header.Get("X-Admin-ID"),
			"actor_role": r.Header.Get("X-Admin-Role"),
			"method":     r.Method,
			"path":       r.URL.Path,
			"status":     rec.status,
		}
		go a.send(entry)
	})
}

func (a *Recorder) send(entry map[string]interface{}) {
	body, _ := json.Marshal(entry)
	resp, err := a.client.Post(a.iamURL+"/internal/v1/audit-logs", "application/json", bytes.NewReader(body))
	if err != nil {
		log.Printf("[AUDIT] failed to ship entry: %v", err)
		return
	}
	resp.Body.Close()
}
