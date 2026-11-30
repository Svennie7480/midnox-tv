// midnox Preise Sammler: speichert Angebotsseiten (Rohdaten) und schickt fertige Angebotslisten an den Server.
//   sammler.exe dump            -> laedt die Seiten aus sammler.json und speichert sie im Ordner "rohdaten"
//   sammler.exe push datei.json -> schickt eine Angebotsliste ({"chain":..,"offers":[..]}) an deinen Server
package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"
)

type Source struct {
	Chain string `json:"chain"`
	URL   string `json:"url"`
}
type Config struct {
	Server  string   `json:"server"`
	Token   string   `json:"token"`
	Region  string   `json:"region"`
	Sources []Source `json:"sources"`
}

const UA = "midnox-preise-sammler/1.0 (private Nutzung; Kontakt: svennie7480@github)"

func defaults() Config {
	return Config{
		Server: "https://midnox.de/midnoxtv/preise/index.php", Token: "HIER-IMPORT-SCHLUESSEL", Region: "23611",
		Sources: []Source{
			{"Penny", "https://www.penny.de/angebote"},
			{"REWE", "https://www.rewe.de/angebote/"},
			{"Kaufland", "https://www.kaufland.de/angebote.html"},
			{"Lidl", "https://www.lidl.de/c/angebote/s10008614"},
			{"Netto", "https://www.netto-online.de/angebote"},
			{"Aldi Nord", "https://www.aldi-nord.de/angebote.html"},
			{"Edeka", "https://www.edeka.de/angebote.jsp"},
		},
	}
}

func exeDir() string {
	e, _ := os.Executable()
	return filepath.Dir(e)
}

func loadCfg() Config {
	p := filepath.Join(exeDir(), "sammler.json")
	var c Config
	b, err := os.ReadFile(p)
	if err != nil {
		c = defaults()
		j, _ := json.MarshalIndent(c, "", "  ")
		os.WriteFile(p, j, 0644)
		fmt.Println("sammler.json angelegt – bitte Server, Schlüssel und Adressen prüfen:", p)
		return c
	}
	json.Unmarshal(b, &c)
	return c
}

// erlaubt prueft robots.txt (nur einfache Disallow-Regeln fuer User-agent: *)
func erlaubt(client *http.Client, raw string) bool {
	u, err := url.Parse(raw)
	if err != nil {
		return false
	}
	req, _ := http.NewRequest("GET", u.Scheme+"://"+u.Host+"/robots.txt", nil)
	req.Header.Set("User-Agent", UA)
	resp, err := client.Do(req)
	if err != nil || resp.StatusCode != 200 {
		return true
	}
	defer resp.Body.Close()
	sc := bufio.NewScanner(resp.Body)
	star := false
	for sc.Scan() {
		l := strings.TrimSpace(sc.Text())
		if i := strings.Index(l, "#"); i >= 0 {
			l = strings.TrimSpace(l[:i])
		}
		low := strings.ToLower(l)
		if strings.HasPrefix(low, "user-agent:") {
			star = strings.TrimSpace(low[11:]) == "*"
		} else if star && strings.HasPrefix(low, "disallow:") {
			d := strings.TrimSpace(l[9:])
			if d != "" && d != "/" && strings.HasPrefix(u.Path, d) {
				return false
			}
			if d == "/" {
				return false
			}
		}
	}
	return true
}

func dump(c Config) {
	dir := filepath.Join(exeDir(), "rohdaten")
	os.MkdirAll(dir, 0755)
	client := &http.Client{Timeout: 40 * time.Second}
	day := time.Now().Format("2006-01-02")
	for _, s := range c.Sources {
		fmt.Printf("%-10s %s\n", s.Chain, s.URL)
		if !erlaubt(client, s.URL) {
			fmt.Println("   -> von robots.txt nicht erlaubt, übersprungen")
			continue
		}
		req, _ := http.NewRequest("GET", s.URL, nil)
		req.Header.Set("User-Agent", UA)
		req.Header.Set("Accept-Language", "de-DE,de;q=0.9")
		resp, err := client.Do(req)
		if err != nil {
			fmt.Println("   -> Fehler:", err)
			continue
		}
		b, _ := io.ReadAll(io.LimitReader(resp.Body, 20<<20))
		resp.Body.Close()
		name := fmt.Sprintf("%s_%s_%d.html", strings.ReplaceAll(strings.ToLower(s.Chain), " ", "-"), day, resp.StatusCode)
		os.WriteFile(filepath.Join(dir, name), b, 0644)
		fmt.Printf("   -> HTTP %d, %d KB gespeichert als %s\n", resp.StatusCode, len(b)/1024, name)
		time.Sleep(4 * time.Second) // freundlich: nur wenige Anfragen
	}
	fmt.Println("\nFertig. Schick die Dateien aus dem Ordner 'rohdaten' an Claude, damit die Auslese-Regeln gebaut werden.")
}

func push(c Config, file string) {
	b, err := os.ReadFile(file)
	if err != nil {
		fmt.Println("Datei nicht lesbar:", err)
		return
	}
	var j map[string]interface{}
	if json.Unmarshal(b, &j) != nil {
		fmt.Println("Keine gültige JSON-Datei")
		return
	}
	if _, ok := j["region"]; !ok {
		j["region"] = c.Region
	}
	body, _ := json.Marshal(j)
	req, _ := http.NewRequest("POST", c.Server+"?a=import", strings.NewReader(string(body)))
	req.Header.Set("X-Token", c.Token)
	req.Header.Set("Content-Type", "application/json")
	resp, err := (&http.Client{Timeout: 60 * time.Second}).Do(req)
	if err != nil {
		fmt.Println("Fehler:", err)
		return
	}
	defer resp.Body.Close()
	r, _ := io.ReadAll(resp.Body)
	fmt.Println(resp.StatusCode, string(r))
}

func main() {
	c := loadCfg()
	if len(os.Args) < 2 {
		fmt.Println("Aufruf: sammler dump | sammler push datei.json")
		return
	}
	switch os.Args[1] {
	case "dump":
		dump(c)
	case "push":
		if len(os.Args) < 3 {
			fmt.Println("Aufruf: sammler push datei.json")
			return
		}
		push(c, os.Args[2])
	default:
		fmt.Println("Unbekannter Befehl")
	}
}
