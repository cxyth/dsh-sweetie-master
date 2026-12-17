param(
  [Parameter(Mandatory = $true)]
  [string] $ImagePath,
  [string] $Language = 'zh-Hans-CN'
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$utf8 = New-Object System.Text.UTF8Encoding($false)
[Console]::OutputEncoding = $utf8
$OutputEncoding = $utf8

function Write-OcrResult([object] $Payload) {
  $json = $Payload | ConvertTo-Json -Depth 8 -Compress
  [Console]::Out.Write("__QUIZ_OCR__$json")
}

try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType = WindowsRuntime]
  $null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Foundation, ContentType = WindowsRuntime]
  $null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
  $null = [Windows.Media.Ocr.OcrResult, Windows.Foundation, ContentType = WindowsRuntime]
  $null = [Windows.Globalization.Language, Windows.Foundation, ContentType = WindowsRuntime]

  $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and
    $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
  } | Select-Object -First 1)
  if ($null -eq $asTaskGeneric) {
    throw 'Windows Runtime async support is unavailable in this PowerShell host.'
  }

  function Await-WinRt([object] $Operation, [Type] $ResultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($Operation))
    $netTask.Wait(-1) | Out-Null
    return $netTask.Result
  }

  $resolved = [System.IO.Path]::GetFullPath($ImagePath)
  if (-not [System.IO.File]::Exists($resolved)) {
    throw "Image file not found: $resolved"
  }

  # Read the bytes in .NET and bridge a MemoryStream into WinRT. StorageFile
  # cannot open every location a desktop process can (for example a mapped
  # drive such as X:), so it must not be used here.
  $bytes = [System.IO.File]::ReadAllBytes($resolved)
  $memoryStream = New-Object System.IO.MemoryStream(, $bytes)
  $stream = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($memoryStream)
  $decoder = Await-WinRt ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bitmap = Await-WinRt ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])

  $engine = $null
  try {
    $language = [Windows.Globalization.Language]::new($Language)
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($language)
  } catch {
    $engine = $null
  }
  if ($null -eq $engine) {
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
  }
  if ($null -eq $engine) {
    Write-OcrResult ([ordered]@{
      ok = $false
      code = 'ocr-language-unavailable'
      message = "Windows OCR has no recognizer for $Language. Install the Chinese (Simplified) OCR language feature in Windows Settings."
    })
    exit 2
  }

  $recognized = Await-WinRt ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
  $lines = @()
  foreach ($line in $recognized.Lines) {
    $words = @()
    foreach ($word in $line.Words) { $words += [string] $word.Text }
    $lines += [ordered]@{
      text = [string] $line.Text
      words = $words
    }
  }
  $text = (@($lines | ForEach-Object { $_.text }) -join "`n")

  Write-OcrResult ([ordered]@{
    ok = $true
    engine = 'Windows.Media.Ocr'
    language = [string] $engine.RecognizerLanguage.LanguageTag
    width = [int] $decoder.PixelWidth
    height = [int] $decoder.PixelHeight
    text = $text
    lines = $lines
  })
  exit 0
} catch {
  Write-OcrResult ([ordered]@{
    ok = $false
    code = 'ocr-failed'
    message = [string] $_.Exception.Message
    detail = [string] $_.Exception.ToString()
  })
  exit 2
}
