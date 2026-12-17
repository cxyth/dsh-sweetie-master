param(
  [Parameter(Mandatory = $true)]
  [string] $OutputPath,
  [string] $Hint = '',
  # Test seam: "left,top,width,height" relative to the virtual screen; skips the overlay.
  [string] $Rect = '',
  # Test seam: "left,top,width,height" inside the overlay; paints it briefly, then closes.
  [string] $AutoSelect = ''
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$utf8 = New-Object System.Text.UTF8Encoding($false)
[Console]::OutputEncoding = $utf8
$OutputEncoding = $utf8

function Write-CaptureResult([object] $Payload) {
  $json = $Payload | ConvertTo-Json -Depth 5 -Compress
  [Console]::Out.Write("__QUIZ_CAPTURE__$json")
}

try {
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -AssemblyName System.Drawing
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class DshQuizDpi {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr value);
  public static void Enable() {
    try {
      if (!SetProcessDpiAwarenessContext(new IntPtr(-4))) SetProcessDPIAware();
    } catch {
      try { SetProcessDPIAware(); } catch { }
    }
  }
}
'@
  [DshQuizDpi]::Enable()

  $bounds = [System.Windows.Forms.SystemInformation]::VirtualScreen
  if ($bounds.Width -le 0 -or $bounds.Height -le 0) {
    throw 'The virtual desktop has no capturable area.'
  }

  $form = $null
  $shot = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($shot)
  try {
    $graphics.CopyFromScreen($bounds.Left, $bounds.Top, 0, 0, $bounds.Size, [System.Drawing.CopyPixelOperation]::SourceCopy)
  } finally {
    $graphics.Dispose()
  }

  function Save-Crop([System.Drawing.Bitmap] $Source, [int] $X, [int] $Y, [int] $Width, [int] $Height, [string] $Path) {
    $safeX = [Math]::Max(0, [Math]::Min($Source.Width - 1, $X))
    $safeY = [Math]::Max(0, [Math]::Min($Source.Height - 1, $Y))
    $safeW = [Math]::Max(1, [Math]::Min($Source.Width - $safeX, $Width))
    $safeH = [Math]::Max(1, [Math]::Min($Source.Height - $safeY, $Height))
    $crop = $Source.Clone((New-Object System.Drawing.Rectangle($safeX, $safeY, $safeW, $safeH)), [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    try {
      $crop.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally {
      $crop.Dispose()
    }
    return @{ width = $safeW; height = $safeH }
  }

  if ($Rect -ne '') {
    $parts = $Rect.Split(',')
    if ($parts.Length -ne 4) { throw 'Rect must be left,top,width,height.' }
    $rx = [int] $parts[0]; $ry = [int] $parts[1]; $rw = [int] $parts[2]; $rh = [int] $parts[3]
    if ($rw -le 0 -or $rh -le 0) { throw 'Rect width and height must be positive.' }
    $info = Save-Crop $shot $rx $ry $rw $rh $OutputPath
    Write-CaptureResult ([ordered]@{ ok = $true; width = $info.width; height = $info.height })
    exit 0
  }

  $state = @{ Start = $null; Current = $null; Completed = $false }
  $autoMode = ($AutoSelect -ne '')
  $form = New-Object System.Windows.Forms.Form
  $form.Text = 'wisdom-quiz-capture'
  $form.AutoScaleMode = [System.Windows.Forms.AutoScaleMode]::None
  $form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::None
  $form.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
  $form.Location = New-Object System.Drawing.Point($bounds.Left, $bounds.Top)
  $form.ClientSize = New-Object System.Drawing.Size($bounds.Width, $bounds.Height)
  $form.MinimumSize = New-Object System.Drawing.Size(1, 1)
  $form.MaximumSize = New-Object System.Drawing.Size($bounds.Width, $bounds.Height)
  $form.TopMost = $true
  $form.ShowInTaskbar = $false
  $form.KeyPreview = $true
  $form.BackgroundImage = $shot
  $form.BackgroundImageLayout = [System.Windows.Forms.ImageLayout]::None
  $form.Cursor = [System.Windows.Forms.Cursors]::Cross
  $form.AccessibleRole = [System.Windows.Forms.AccessibleRole]::Dialog
  $form.AccessibleName = 'Wisdom quiz screenshot selection'
  $form.AccessibleDescription = $Hint
  $doubleBuffered = $form.GetType().GetProperty('DoubleBuffered', [System.Reflection.BindingFlags]'Instance,NonPublic')
  if ($null -ne $doubleBuffered) { $doubleBuffered.SetValue($form, $true) }

  $form.add_MouseDown({
    param($sender, $eventArgs)
    if ($autoMode) { return }
    if ($eventArgs.Button -eq [System.Windows.Forms.MouseButtons]::Left) {
      $state.Start = $eventArgs.Location
      $state.Current = $eventArgs.Location
      $sender.Invalidate()
    } elseif ($eventArgs.Button -eq [System.Windows.Forms.MouseButtons]::Right) {
      $state.Completed = $false
      $sender.Close()
    }
  })
  $form.add_MouseMove({
    param($sender, $eventArgs)
    if (-not $autoMode -and $null -ne $state.Start) {
      $state.Current = $eventArgs.Location
      $sender.Invalidate()
    }
  })
  $form.add_MouseUp({
    param($sender, $eventArgs)
    if ($autoMode) { return }
    if ($eventArgs.Button -eq [System.Windows.Forms.MouseButtons]::Left -and $null -ne $state.Start) {
      $state.Current = $eventArgs.Location
      $state.Completed = $true
      $sender.Close()
    }
  })
  $form.add_KeyDown({
    param($sender, $eventArgs)
    if ($autoMode) { return }
    $keyCode = $eventArgs.KeyCode
    if ($keyCode -eq [System.Windows.Forms.Keys]::Escape) {
      $state.Completed = $false
      $eventArgs.Handled = $true
      $sender.Close()
      return
    }
    $cw = [int] $sender.ClientSize.Width
    $ch = [int] $sender.ClientSize.Height
    $needsDefault = ($null -eq $state.Start -or $null -eq $state.Current)
    if ($keyCode -eq [System.Windows.Forms.Keys]::Enter) {
      if ($needsDefault) {
        $boxW = [int] [Math]::Max(24, $cw * 0.6)
        $boxH = [int] [Math]::Max(24, $ch * 0.22)
        $boxX = [int] [Math]::Floor(($cw - $boxW) / 2)
        $boxY = [int] [Math]::Floor(($ch - $boxH) / 2)
        $state.Start = New-Object System.Drawing.Point($boxX, $boxY)
        $state.Current = New-Object System.Drawing.Point(($boxX + $boxW), ($boxY + $boxH))
      }
      $state.Completed = $true
      $eventArgs.Handled = $true
      $sender.Close()
      return
    }
    $dx = 0
    $dy = 0
    if ($keyCode -eq [System.Windows.Forms.Keys]::Left) {
      $dx = -16
    } elseif ($keyCode -eq [System.Windows.Forms.Keys]::Right) {
      $dx = 16
    } elseif ($keyCode -eq [System.Windows.Forms.Keys]::Up) {
      $dy = -16
    } elseif ($keyCode -eq [System.Windows.Forms.Keys]::Down) {
      $dy = 16
    } else {
      return
    }

    if ($needsDefault) {
      $boxW = [int] [Math]::Max(24, $cw * 0.6)
      $boxH = [int] [Math]::Max(24, $ch * 0.22)
      $boxX = [int] [Math]::Floor(($cw - $boxW) / 2)
      $boxY = [int] [Math]::Floor(($ch - $boxH) / 2)
      $state.Start = New-Object System.Drawing.Point($boxX, $boxY)
      $state.Current = New-Object System.Drawing.Point(($boxX + $boxW), ($boxY + $boxH))
    }

    $x = [Math]::Min($state.Start.X, $state.Current.X)
    $y = [Math]::Min($state.Start.Y, $state.Current.Y)
    $w = [Math]::Abs($state.Current.X - $state.Start.X)
    $h = [Math]::Abs($state.Current.Y - $state.Start.Y)
    if ($eventArgs.Shift) {
      if ($dx -lt 0) { $w = [Math]::Max(24, $w - 16) } elseif ($dx -gt 0) { $w = $w + 16 }
      if ($dy -lt 0) { $h = [Math]::Max(24, $h - 16) } elseif ($dy -gt 0) { $h = $h + 16 }
      $w = [Math]::Min($w, $cw - $x)
      $h = [Math]::Min($h, $ch - $y)
    } else {
      $x = [Math]::Max(0, [Math]::Min($cw - $w, $x + $dx))
      $y = [Math]::Max(0, [Math]::Min($ch - $h, $y + $dy))
    }
    $state.Start = New-Object System.Drawing.Point([int] $x, [int] $y)
    $state.Current = New-Object System.Drawing.Point([int] ($x + $w), [int] ($y + $h))
    $state.Completed = $false
    $sender.Invalidate()
    $eventArgs.Handled = $true
    $eventArgs.SuppressKeyPress = $true
  })
  $form.add_Paint({
    param($sender, $eventArgs)
    $g = $eventArgs.Graphics
    $cw = $sender.ClientSize.Width
    $ch = $sender.ClientSize.Height
    if ($null -ne $state.Start -and $null -ne $state.Current) {
      $x1 = [Math]::Min($state.Start.X, $state.Current.X)
      $y1 = [Math]::Min($state.Start.Y, $state.Current.Y)
      $x2 = [Math]::Max($state.Start.X, $state.Current.X)
      $y2 = [Math]::Max($state.Start.Y, $state.Current.Y)
      $w = $x2 - $x1
      $h = $y2 - $y1
      if ($w -gt 0 -and $h -gt 0) {
        $dim = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(125, 0, 0, 0))
        try {
          $g.FillRectangle($dim, 0, 0, $cw, $y1)
          $g.FillRectangle($dim, 0, $y1, $x1, $h)
          $g.FillRectangle($dim, $x2, $y1, $cw - $x2, $h)
          $g.FillRectangle($dim, 0, $y2, $cw, $ch - $y2)
        } finally {
          $dim.Dispose()
        }
        $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 255, 207, 92), 2)
        try {
          $g.DrawRectangle($pen, $x1, $y1, $w, $h)
        } finally {
          $pen.Dispose()
        }
      }
    }
    if ($Hint -ne '') {
      $font = New-Object System.Drawing.Font('Microsoft YaHei UI', 15, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
      $textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
      $panelBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(218, 20, 26, 42))
      try {
        $measure = $g.MeasureString($Hint, $font)
        $boxW = [Math]::Min($cw - 24, [Math]::Ceiling($measure.Width) + 32)
        $boxH = [Math]::Ceiling($measure.Height) + 20
        $boxX = [Math]::Max(12, [Math]::Floor(($cw - $boxW) / 2))
        $boxY = 28
        $g.FillRectangle($panelBrush, $boxX, $boxY, $boxW, $boxH)
        $format = New-Object System.Drawing.StringFormat
        $format.Alignment = [System.Drawing.StringAlignment]::Center
        $format.LineAlignment = [System.Drawing.StringAlignment]::Center
        $g.DrawString($Hint, $font, $textBrush, (New-Object System.Drawing.RectangleF($boxX, $boxY, $boxW, $boxH)), $format)
        $format.Dispose()
      } finally {
        $font.Dispose()
        $textBrush.Dispose()
        $panelBrush.Dispose()
      }
    }
  })

  if ($AutoSelect -ne '') {
    $autoParts = $AutoSelect.Split(',')
    if ($autoParts.Length -ne 4) { throw 'AutoSelect must be left,top,width,height.' }
    $ax = [int] $autoParts[0]; $ay = [int] $autoParts[1]; $aw = [int] $autoParts[2]; $ah = [int] $autoParts[3]
    $state.Start = New-Object System.Drawing.Point($ax, $ay)
    $state.Current = New-Object System.Drawing.Point(($ax + $aw), ($ay + $ah))
    $state.Completed = $true
    $autoTimer = New-Object System.Windows.Forms.Timer
    $autoTimer.Interval = 450
    $autoTimer.add_Tick({
      $autoTimer.Stop()
      $form.Close()
    })
    $form.add_Shown({ $autoTimer.Start() })
  }

  [void] $form.ShowDialog()
  $start = $state.Start
  $current = $state.Current
  $completed = [bool] $state.Completed

  if (-not $completed -or $null -eq $start -or $null -eq $current) {
    Write-CaptureResult ([ordered]@{ ok = $false; code = 'screenshot-cancelled'; message = 'Selection was cancelled.' })
    exit 3
  }

  $left = [Math]::Min($start.X, $current.X)
  $top = [Math]::Min($start.Y, $current.Y)
  $width = [Math]::Abs($current.X - $start.X)
  $height = [Math]::Abs($current.Y - $start.Y)
  if ($width -lt 6 -or $height -lt 6) {
    Write-CaptureResult ([ordered]@{ ok = $false; code = 'screenshot-too-small'; message = 'Selection is too small.' })
    exit 4
  }

  $info = Save-Crop $shot $left $top $width $height $OutputPath
  Write-CaptureResult ([ordered]@{ ok = $true; width = $info.width; height = $info.height })
  exit 0
} catch {
  Write-CaptureResult ([ordered]@{
    ok = $false
    code = 'screenshot-failed'
    message = [string] $_.Exception.Message
  })
  exit 2
} finally {
  if ($null -ne $form) { $form.Dispose() }
  if ($null -ne $shot) { $shot.Dispose() }
}
