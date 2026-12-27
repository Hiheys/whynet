export default {
  "dns.system": "System",
  "dns.os": "Resolver systemowy",
  "dns.more": "+{n} więcej",
  "dns.cloudflare": "Cloudflare",
  "dns.google": "Google",
  timeout: "limit czasu",
  local: "Sieć lokalna",
  gateway: "Brama",
  dns: "DNS",
  internet: "Internet",
  https: "HTTPS",
  target: "cel",
  ok: "OK",
  warn: "Ostrzeżenie",
  fail: "Błąd",
  skipped: "Pominięto",
  verdict: "DIAGNOZA",
  days: "dni",
  loss: "straty",
  hint: "Użyj --json, aby uzyskać wynik w formacie JSON.",
  pause: "Naciśnij Enter, aby zamknąć...",
  usage:
    "Nieprawidłowe argumenty. Podaj nazwę hosta lub adres IPv4 i sprawdź --help.",
  error: "Diagnostyka nie powiodła się.",
  "https-server-error":
    "Serwer {host} odpowiedział przez HTTPS kodem HTTP {code}.",
  "https-server-error.action":
    "Sprawdź stronę stanu usługi lub spróbuj ponownie później.",
  help: "[host] [opcje]\nAdres IPv4 lub nazwa hosta (domyślnie {host})\n  --watch  Powtarzaj po 5 s (Ctrl+C kończy, z --json po jednym wyniku w wierszu)\n  --json  Wynik w formacie JSON\n  --lang <en/pl>  Język (domyślnie automatyczny)\n  --no-color  Wyłącz kolory\n  --timeout <s>  Limit czasu testu (1-30 s, domyślnie 4)\n  -v, --version  Wersja\n  -h, --help  Pomoc",
  "no-network": "Brak aktywnego połączenia IPv4.",
  "no-network.action": "Sprawdź kabel lub Wi-Fi i spróbuj ponownie.",
  apipa: "Komputer ma adres 169.254.x.x. Serwer DHCP nie przydzielił adresu.",
  "apipa.action": "Uruchom router ponownie i połącz się jeszcze raz.",
  "no-gateway": "Nie wykryto bramy domyślnej.",
  "no-gateway.action": "Połącz się ponownie lub sprawdź ustawienia routera.",
  "gateway-unreachable": "Router pod adresem {ip} nie odpowiada.",
  "gateway-unreachable.action":
    "Sprawdź sygnał Wi-Fi lub kabel i uruchom router ponownie.",
  "internet-down-gateway-ok":
    "Sieć lokalna działa, ale router nie zapewnia dostępu do internetu.",
  "internet-down-gateway-ok.action":
    "Uruchom ponownie modem lub router. Jeśli to nie pomoże, skontaktuj się z operatorem.",
  "dns-failing": "Internet działa, ale DNS nie może rozpoznać nazwy.",
  "dns-failing.action":
    "Ustaw DNS na 1.1.1.1 lub 8.8.8.8 albo uruchom router ponownie.",
  "dns-system-only-broken":
    "Skonfigurowany DNS ({ip}) nie działa. Publiczny DNS odpowiada.",
  "dns-system-only-broken.action":
    "Zmień serwer DNS w ustawieniach sieci lub routera.",
  "dns-slow": "DNS odpowiada wolno ({ms} ms).",
  "dns-slow.action": "Wypróbuj 1.1.1.1 lub 8.8.8.8.",
  "https-tls-error": "Błąd TLS dla {host} ({code}).",
  "https-tls-error.action":
    "Sprawdź datę, godzinę, serwer proxy i skanowanie HTTPS w antywirusie.",
  "cert-expiring": "Certyfikat witryny {host} wkrótce wygaśnie.",
  "cert-expiring.action":
    "Poproś administratora witryny o odnowienie certyfikatu.",
  "https-unreachable":
    "Sieć i DNS działają, ale połączenie HTTPS z {host} nie powiodło się.",
  "https-unreachable.action": "Sprawdź dostępność strony i ustawienia zapory.",
  "gateway-lossy":
    "Niestabilne połączenie z routerem (utrata {loss}% pakietów / {ms} ms).",
  "gateway-lossy.action": "Podejdź bliżej routera lub użyj kabla.",
  "latency-high": "Duże opóźnienie połączenia z internetem ({ms} ms).",
  "latency-high.action": "Sprawdź pobierane pliki i jakość sygnału Wi-Fi.",
  "icmp-blocked": "Sieć prawdopodobnie blokuje ping. TCP działa.",
  "icmp-blocked.action": "Zwykle nie wymaga to interwencji.",
  "check-failed": "Test sieci zakończył się błędem.",
  "check-failed.action": "Sprawdź szczegóły błędu poniżej.",
  "check-warning": "Wykryto problem z połączeniem.",
  "check-warning.action": "Sprawdź szczegóły ostrzeżenia poniżej.",
  "all-ok": "Wszystko działa prawidłowo.",
};
