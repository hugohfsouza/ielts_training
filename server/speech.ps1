param([Parameter(Mandatory=$true)][string]$OutputFile)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$lines = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadToEnd())) | ConvertFrom-Json
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
    $english = @($voice.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like 'en-*' })
    if (-not $english.Count) { throw 'No English voice available' }
    $voice.SetOutputToWaveFile($OutputFile)
    foreach ($line in $lines) {
        $i = $line.speaker % $english.Count
        $voice.SelectVoice($english[$i].VoiceInfo.Name)
        $voice.Rate = if ($line.speaker % 2) { 0 } else { -1 }
        $voice.Speak([string]$line.text)
    }
} finally {
    $voice.Dispose()
}
