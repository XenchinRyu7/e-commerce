package monitor

import (
	"encoding/json"
	"net/http"
	"sync"
	"time"
)

type ServiceTarget struct {
	Name string
	Zone string
	URL  string
}

type ServiceStatus struct {
	Name      string `json:"name"`
	Zone      string `json:"zone"`
	Status    string `json:"status"`
	LatencyMS int64  `json:"latency_ms"`
	CheckedAt string `json:"checked_at"`
}

// HealthHandler probes /health across all registered microservices concurrently.
func HealthHandler(targets []ServiceTarget) http.Handler {
	client := &http.Client{Timeout: 2 * time.Second}
	return http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		results := make([]ServiceStatus, len(targets))
		var wg sync.WaitGroup
		now := time.Now().UTC().Format(time.RFC3339)

		for i, t := range targets {
			wg.Add(1)
			go func(idx int, tgt ServiceTarget) {
				defer wg.Done()
				start := time.Now()
				resp, err := client.Get(tgt.URL + "/health")
				lat := time.Since(start).Milliseconds()
				st := "DOWN"
				if err == nil {
					resp.Body.Close()
					if resp.StatusCode == http.StatusOK {
						st = "UP"
					}
				}
				results[idx] = ServiceStatus{
					Name:      tgt.Name,
					Zone:      tgt.Zone,
					Status:    st,
					LatencyMS: lat,
					CheckedAt: now,
				}
			}(i, t)
		}
		wg.Wait()

		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]interface{}{
			"success": true,
			"data":    results,
		})
	})
}
