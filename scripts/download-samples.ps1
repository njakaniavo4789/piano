param(
  [string]$OutputDir = "C:\Users\admin\Desktop\pianoApp\public\sounds\piano"
)

Write-Host "=== Téléchargement Samples Piano (Salamander Grand Piano) ===" -ForegroundColor Cyan
Write-Host "Source: https://github.com/sfzinstruments/SalamanderGrandPiano" -ForegroundColor DarkGray
Write-Host ""

$baseUrl = "https://raw.githubusercontent.com/sfzinstruments/SalamanderGrandPiano/master/Samples"

$notes = @(
  "A0","A#0","B0","C1","C#1","D1","D#1","E1","F1","F#1","G1","G#1","A1","A#1","B1",
  "C2","C#2","D2","D#2","E2","F2","F#2","G2","G#2","A2","A#2","B2",
  "C3","C#3","D3","D#3","E3","F3","F#3","G3","G#3","A3","A#3","B3",
  "C4","C#4","D4","D#4","E4","F4","F#4","G4","G#4","A4","A#4","B4",
  "C5","C#5","D5","D#5","E5","F5","F#5","G5","G#5","A5","A#5","B5",
  "C6","C#6","D6","D#6","E6","F6","F#6","G6","G#6","A6","A#6","B6",
  "C7","C#7","D7","D#7","E7","F7","F#7","G7","G#7","A7","A#7","B7",
  "C8"
)

if (-not (Test-Path -LiteralPath $OutputDir)) {
  New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$total = $notes.Count
$current = 0

foreach ($note in $notes) {
  $current++
  $percent = [math]::Round(($current / $total) * 100, 1)
  Write-Progress -Activity "Téléchargement des samples..." -Status "$note ($current/$total)" -PercentComplete $percent

  $fileName = "$note.mp3"
  $url = "$baseUrl/$fileName"
  $output = Join-Path -Path $OutputDir -ChildPath $fileName

  if (-not (Test-Path -LiteralPath $output)) {
    try {
      Invoke-WebRequest -Uri $url -OutFile $output -ErrorAction Stop
      Write-Host "[$current/$total] $note - OK" -ForegroundColor Green
    } catch {
      Write-Host "[$current/$total] $note - ÉCHEC" -ForegroundColor Red
    }
  } else {
    Write-Host "[$current/$total] $note - déjà présent" -ForegroundColor Yellow
  }
}

Write-Progress -Activity "Téléchargement des samples..." -Completed
Write-Host ""
Write-Host "Téléchargement terminé !" -ForegroundColor Cyan
Write-Host "Samples sauvegardés dans : $OutputDir" -ForegroundColor Cyan
Write-Host ""
Write-Host "NOTE: Si votre navigateur bloque l'audio après téléchargement," -ForegroundColor Yellow
Write-Host "      redémarrez le serveur de développement (npm run dev)." -ForegroundColor Yellow
