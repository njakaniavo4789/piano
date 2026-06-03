# Téléchargement des vidéos pour la section "4 accords magiques"
# Nécessite yt-dlp: https://github.com/yt-dlp/yt-dlp
# Installer: winget install yt-dlp.yt-dlp

# Certaines vidéos officielles peuvent être bloquées selon la région.
# Remplacez les URL ci-dessous par des vidéos qui fonctionnent dans votre pays.

$VIDEOS = @{
    "libre"              = "https://www.youtube.com/watch?v=G8d_Z5Rc5ro"
    "let-it-be"          = "https://www.youtube.com/watch?v=QDYfEBY9NM4"
    "someone-like-you"   = "https://www.youtube.com/watch?v=hLQl3WQQoQ0"
    "no-woman"           = "https://www.youtube.com/watch?v=IT08ZTsRqFc"
}

$OUT_DIR = "$PSScriptRoot\..\app\public\videos"
if (-not (Test-Path $OUT_DIR)) { New-Item -ItemType Directory -Path $OUT_DIR -Force }

foreach ($song in $VIDEOS.Keys) {
    $url = $VIDEOS[$song]
    $out = "$OUT_DIR\$song.mp4"
    if (Test-Path $out) {
        Write-Host "✓ $song.mp4 déjà présent"
    } else {
        Write-Host "↓ Téléchargement de $song ..."
        yt-dlp -f "bestvideo[height<=480]+bestaudio/best[height<=480]" -o "$OUT_DIR\$song.%(ext)s" --merge-output-format mp4 $url
        if ($?) { Write-Host "✓ $song.mp4 téléchargé" } else { Write-Host "✗ Échec: $song — remplacez l'URL dans le script" }
    }
}
