# ROCKK STYLE - commercial package image generator (Windows, GDI+)
# Run: powershell.exe -NoProfile -ExecutionPolicy Bypass -File commercial/tools/make-promo-images.ps1
# Generates the box cover and the promo images in commercial/box and commercial/images.
# No external files: all fireworks and text are drawn by this script.

Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'
# ASCII-safe glyphs built at runtime (the script file is plain ASCII).
$MID = [string][char]0x00B7
$BUL = [string][char]0x2022

$root = Split-Path -Parent $PSScriptRoot
$boxDir = Join-Path $root 'box'
$imgDir = Join-Path $root 'images'
New-Item -ItemType Directory -Force -Path $boxDir, $imgDir | Out-Null

function C([string]$hex, [int]$a = 255) {
  $r = [Convert]::ToInt32($hex.Substring(1, 2), 16)
  $g = [Convert]::ToInt32($hex.Substring(3, 2), 16)
  $b = [Convert]::ToInt32($hex.Substring(5, 2), 16)
  return [System.Drawing.Color]::FromArgb($a, $r, $g, $b)
}

function New-Canvas([int]$w, [int]$h, [int]$seed = 7, [float]$horizon = 0.80) {
  $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAlias
  $rect = New-Object System.Drawing.Rectangle 0, 0, $w, $h
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, (C '#04050d'), (C '#171034'), ([float]75)
  $g.FillRectangle($bg, $rect)
  $bg.Dispose()

  # horizon glow
  foreach ($t in @(@{ c = '#3a1c6e'; a = 40; w = 1.5; h = 0.9 }, @{ c = '#5a2a7a'; a = 30; w = 1.0; h = 0.55 }, @{ c = '#ff5a8a'; a = 14; w = 0.7; h = 0.32 })) {
    $ew = $w * $t.w; $eh = $h * $t.h
    $br = New-Object System.Drawing.SolidBrush (C $t.c $t.a)
    $g.FillEllipse($br, [float]($w / 2 - $ew / 2), [float]($h * $horizon - $eh / 2), [float]$ew, [float]$eh)
    $br.Dispose()
  }

  # stars
  $rnd = New-Object System.Random $seed
  $n = [int]($w * $h / 9000)
  for ($i = 0; $i -lt $n; $i++) {
    $x = [float]($rnd.NextDouble() * $w)
    $y = [float]($rnd.NextDouble() * $h * $horizon)
    $d = [float](0.8 + $rnd.NextDouble() * 2.0)
    $br = New-Object System.Drawing.SolidBrush (C '#ffffff' (40 + $rnd.Next(0, 130)))
    $g.FillEllipse($br, $x, $y, $d, $d)
    $br.Dispose()
  }

  # dark ground / water
  $gy = [float]($h * $horizon)
  $gr = New-Object System.Drawing.RectangleF 0, $gy, ([float]$w), ([float]($h - $gy))
  if ($gr.Height -gt 0) {
    $gb = New-Object System.Drawing.Drawing2D.LinearGradientBrush $gr, (C '#0b0d1d' 230), (C '#02030a' 255), ([float]90)
    $g.FillRectangle($gb, $gr)
    $gb.Dispose()
  }

  # vignette top/sides
  $vg = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, (C '#000000' 130), (C '#000000' 0), ([float]90)
  $vg.Dispose()

  return @{ bmp = $bmp; g = $g; w = $w; h = $h; horizon = $horizon }
}

function Draw-Burst($cv, [float]$cx, [float]$cy, [float]$rad, [string]$hex, [int]$rays = 110, [int]$seed = 1, [float]$glow = 1.0) {
  $g = $cv.g
  # soft core glow
  for ($i = 7; $i -ge 1; $i--) {
    $rr = [float]($rad * 0.5 * $i / 7)
    $br = New-Object System.Drawing.SolidBrush (C $hex ([int](9 * $glow)))
    $g.FillEllipse($br, [float]($cx - $rr), [float]($cy - $rr), [float]($rr * 2), [float]($rr * 2))
    $br.Dispose()
  }
  $rnd = New-Object System.Random $seed
  for ($i = 0; $i -lt $rays; $i++) {
    $ang = ($i / $rays) * 2 * [Math]::PI + ($rnd.NextDouble() - 0.5) * 0.10
    $len = $rad * (0.52 + 0.48 * $rnd.NextDouble())
    $x0 = [float]($cx + [Math]::Cos($ang) * $rad * 0.05)
    $y0 = [float]($cy + [Math]::Sin($ang) * $rad * 0.05)
    $x1 = [float]($cx + [Math]::Cos($ang) * $len)
    $y1 = [float]($cy + [Math]::Sin($ang) * $len)
    $a = [int](60 + 120 * $rnd.NextDouble())
    $pen = New-Object System.Drawing.Pen (C $hex $a), ([float](1.1 + 1.9 * $rnd.NextDouble()))
    $g.DrawLine($pen, $x0, $y0, $x1, $y1)
    $pen.Dispose()
    # spark at the tip and mid trail
    $d = [float](2.5 + 5.5 * $rnd.NextDouble())
    $br = New-Object System.Drawing.SolidBrush (C '#ffffff' ([int](130 + 90 * $rnd.NextDouble())))
    $g.FillEllipse($br, [float]($x1 - $d / 2), [float]($y1 - $d / 2), $d, $d)
    $br.Dispose()
    if ($rnd.NextDouble() -lt 0.35) {
      $t = 0.45 + 0.35 * $rnd.NextDouble()
      $mx = [float]($cx + [Math]::Cos($ang) * $len * $t)
      $my = [float]($cy + [Math]::Sin($ang) * $len * $t)
      $br2 = New-Object System.Drawing.SolidBrush (C $hex 200)
      $g.FillEllipse($br2, [float]($mx - 1.5), [float]($my - 1.5), [float]3, [float]3)
      $br2.Dispose()
    }
  }
  # bright center
  $d2 = [float]($rad * 0.09)
  $brc = New-Object System.Drawing.SolidBrush (C '#ffffff' 220)
  $g.FillEllipse($brc, [float]($cx - $d2), [float]($cy - $d2), [float]($d2 * 2), [float]($d2 * 2))
  $brc.Dispose()
}

function Draw-Text {
  param(
    $cv, [string]$text, [string]$font = 'Segoe UI', [float]$size = 24, [string]$hex = '#ffffff',
    [int]$a = 255, [float]$x = 0, [float]$y = 0, [string]$align = 'left', [bool]$glow = $false
  )
  $g = $cv.g
  $f = $null
  try { $f = New-Object System.Drawing.Font($font, $size, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel) }
  catch { $f = New-Object System.Drawing.Font('Segoe UI', $size, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel) }
  $sf = New-Object System.Drawing.StringFormat
  if ($align -eq 'center') { $sf.Alignment = [System.Drawing.StringAlignment]::Center }
  elseif ($align -eq 'right') { $sf.Alignment = [System.Drawing.StringAlignment]::Far }
  else { $sf.Alignment = [System.Drawing.StringAlignment]::Near }
  if ($glow) {
    foreach ($o in @(@{dx = 2; dy = 2; al = 70}, @{dx = -2; dy = -1; al = 45}, @{dx = 0; dy = 4; al = 50})) {
      $gb = New-Object System.Drawing.SolidBrush (C $hex $o.al)
      $g.DrawString($text, $f, $gb, [float]($x + $o.dx), [float]($y + $o.dy), $sf)
      $gb.Dispose()
    }
  }
  $br = New-Object System.Drawing.SolidBrush (C $hex $a)
  $g.DrawString($text, $f, $br, $x, $y, $sf)
  $br.Dispose()
  $sf.Dispose()
  $f.Dispose()
}

function Draw-Frame($cv, [string]$hex = '#ffd65c', [int]$inset = 16, [float]$width = 4) {
  $g = $cv.g
  $pen = New-Object System.Drawing.Pen (C $hex 220), $width
  $g.DrawRectangle($pen, $inset, $inset, [int]($cv.w - $inset * 2), [int]($cv.h - $inset * 2))
  $pen.Dispose()
}

function Draw-Rule($cv, [float]$x1, [float]$x2, [float]$y, [string]$hex, [int]$a = 200, [float]$width = 2) {
  $pen = New-Object System.Drawing.Pen (C $hex $a), $width
  $cv.g.DrawLine($pen, $x1, $y, $x2, $y)
  $pen.Dispose()
}

function Save-Jpg($cv, [string]$path) {
  $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
  $ep = New-Object System.Drawing.Imaging.EncoderParameters 1
  $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]92)
  $cv.bmp.Save($path, $codec, $ep)
  $cv.g.Dispose()
  $cv.bmp.Dispose()
  Write-Host "Creato: $path"
}

# ---------------------------------------------------------------- 1. Box cover (1024 x 1024)
$cv = New-Canvas 1024 1024 11 0.69
Draw-Burst $cv 250 270 185 '#ffd65c' 130 3
Draw-Burst $cv 730 230 205 '#ff5a8a' 140 5
Draw-Burst $cv 520 430 140 '#59d8ff' 110 8
Draw-Burst $cv 150 500 110 '#a77bff' 90 13
Draw-Burst $cv 875 490 120 '#ffd65c' 100 21
Draw-Burst $cv 420 150 70 '#ffffff' 60 34 0.7
Draw-Burst $cv 640 520 60 '#59d8ff' 55 55 0.6

$g = $cv.g
$panel = New-Object System.Drawing.SolidBrush (C '#05060f' 200)
$g.FillRectangle($panel, 0, 600, 1024, 424)
$panel.Dispose()
Draw-Rule $cv 16 1008 600 '#ffd65c' 230 4
Draw-Frame $cv '#ffd65c' 18 5

Draw-Text $cv "SECOND LIFE  $MID  FIREWORKS SYSTEM" 'Segoe UI' 23 '#ffd65c' 235 512 620 'center'
Draw-Text $cv 'ROCKK STYLE' 'Impact' 138 '#ffd65c' 255 512 648 'center' $true
Draw-Text $cv 'FIREWORKS ART CREATOR' 'Segoe UI' 42 '#ffffff' 250 512 800 'center'
Draw-Text $cv 'YOUR IMAGINATION. YOUR FIREWORKS. YOUR SKY.' 'Segoe UI' 21 '#59d8ff' 235 512 858 'center'
Draw-Rule $cv 220 804 898 '#a77bff' 170 1.5
Draw-Text $cv "HUD  $MID  WEB CREATOR  $MID  TEXT  $MID  IMAGE  $MID  DRAWING" 'Segoe UI' 21 '#e8eefc' 210 512 908 'center'
Draw-Text $cv "ANIMATION  $MID  COLORS  $MID  EFFECTS  $MID  TIMELINE  $MID  PLAY / STOP" 'Segoe UI' 19 '#8b97b8' 220 512 942 'center'
Save-Jpg $cv (Join-Path $boxDir 'box-cover-1024.jpg')

# ---------------------------------------------------------------- 2. Promo wide (1600 x 900)
$cv = New-Canvas 1600 900 23 0.82
Draw-Burst $cv 1080 330 225 '#ffd65c' 140 4
Draw-Burst $cv 1330 230 170 '#ff5a8a' 115 9
Draw-Burst $cv 860 200 135 '#59d8ff' 100 15
Draw-Burst $cv 1420 520 135 '#a77bff' 95 27
Draw-Burst $cv 760 560 105 '#ffd65c' 85 31
Draw-Burst $cv 1150 600 70 '#ffffff' 60 44 0.6
Draw-Frame $cv '#ffd65c' 16 3

Draw-Text $cv 'SECOND LIFE FIREWORKS SYSTEM' 'Segoe UI' 23 '#59d8ff' 240 76 96
Draw-Text $cv 'ROCKK STYLE' 'Impact' 122 '#ffd65c' 255 72 128 'left' $true
Draw-Text $cv 'FIREWORKS ART CREATOR' 'Segoe UI' 40 '#ffffff' 250 76 268
Draw-Text $cv 'YOUR IMAGINATION. YOUR FIREWORKS. YOUR SKY.' 'Segoe UI' 21 '#59d8ff' 230 76 326
Draw-Rule $cv 76 640 372 '#a77bff' 180 2
Draw-Text $cv 'Scrivi, carica una foto o disegna: il cielo prende forma.' 'Segoe UI' 25 '#e8eefc' 235 76 398
Draw-Text $cv 'Effetti pirotecnici, animazioni, morph e timeline.' 'Segoe UI' 25 '#e8eefc' 235 76 442
Draw-Text $cv 'HUD in Second Life + Web Creator da browser.' 'Segoe UI' 25 '#e8eefc' 235 76 486
Draw-Text $cv 'Spettacoli automatici programmati.' 'Segoe UI' 25 '#e8eefc' 235 76 530
$tile = New-Object System.Drawing.SolidBrush (C '#ffd65c' 235)
$g = $cv.g
$g.FillRectangle($tile, 76, 606, 560, 62)
$tile.Dispose()
Draw-Text $cv 'VERSIONE DEMO DISPONIBILE' 'Impact' 30 '#0b1020' 255 356 621 'center'
Draw-Text $cv "Box commerciale  $MID  HUD 13 sezioni  $MID  installazione guidata" 'Segoe UI' 20 '#8b97b8' 230 76 840
Save-Jpg $cv (Join-Path $imgDir 'promo-wide-1600x900.jpg')

# ---------------------------------------------------------------- 3. Promo square (1024 x 1024)
$cv = New-Canvas 1024 1024 37 0.56
Draw-Burst $cv 300 250 155 '#ffd65c' 115 4
Draw-Burst $cv 720 225 165 '#ff5a8a' 120 12
Draw-Burst $cv 510 395 115 '#59d8ff' 95 19
Draw-Burst $cv 160 380 85 '#a77bff' 75 24
Draw-Burst $cv 860 390 90 '#ffd65c' 75 29
$g = $cv.g
$panel = New-Object System.Drawing.SolidBrush (C '#05060f' 190)
$g.FillRectangle($panel, 0, 520, 1024, 504)
$panel.Dispose()
Draw-Rule $cv 16 1008 520 '#ffd65c' 220 3
Draw-Frame $cv '#ffd65c' 18 5

Draw-Text $cv 'ROCKK STYLE' 'Impact' 104 '#ffd65c' 255 512 548 'center' $true
Draw-Text $cv 'FIREWORKS ART CREATOR' 'Segoe UI' 34 '#ffffff' 250 512 674 'center'
Draw-Text $cv 'YOUR IMAGINATION. YOUR FIREWORKS. YOUR SKY.' 'Segoe UI' 19 '#59d8ff' 230 512 726 'center'
Draw-Rule $cv 240 784 772 '#a77bff' 170 1.5
$bullets = @(
  'Testi, foto e disegni trasformati in punti luminosi',
  'Effetti pirotecnici, animazioni e trasformazioni',
  'Timeline, colori e spettacoli automatici',
  'HUD in Second Life + Web Creator da browser'
)
$y = 796
foreach ($b in $bullets) {
  Draw-Text $cv $BUL 'Segoe UI' 24 '#ffd65c' 255 262 $y 'left'
  Draw-Text $cv $b 'Segoe UI' 23 '#e8eefc' 235 296 $y 'left'
  $y += 42
}
$tile = New-Object System.Drawing.SolidBrush (C '#ffd65c' 235)
$g.FillRectangle($tile, 312, 960, 400, 42)
$tile.Dispose()
Draw-Text $cv 'VERSIONE DEMO DISPONIBILE' 'Impact' 24 '#0b1020' 255 512 968 'center'
Save-Jpg $cv (Join-Path $imgDir 'promo-square-1024.jpg')

# ---------------------------------------------------------------- 4. Promo story (1080 x 1920)
$cv = New-Canvas 1080 1920 51 0.66
Draw-Burst $cv 540 430 320 '#ffd65c' 165 6
Draw-Burst $cv 250 250 175 '#ff5a8a' 110 14
Draw-Burst $cv 830 300 190 '#59d8ff' 115 22
Draw-Burst $cv 540 800 160 '#a77bff' 105 35
Draw-Burst $cv 230 740 110 '#ffd65c' 85 41
Draw-Burst $cv 860 760 115 '#ff5a8a' 85 48
$g = $cv.g
$panel = New-Object System.Drawing.SolidBrush (C '#05060f' 185)
$g.FillRectangle($panel, 0, 1140, 1080, 780)
$panel.Dispose()
Draw-Rule $cv 16 1064 1140 '#ffd65c' 225 3
Draw-Frame $cv '#ffd65c' 18 5

Draw-Text $cv 'YOUR IMAGINATION. YOUR FIREWORKS. YOUR SKY.' 'Segoe UI' 22 '#59d8ff' 235 540 1180 'center'
Draw-Text $cv 'ROCKK' 'Impact' 205 '#ffd65c' 255 540 1212 'center' $true
Draw-Text $cv 'STYLE' 'Impact' 205 '#ffffff' 250 540 1408 'center' $true
Draw-Text $cv 'FIREWORKS ART CREATOR' 'Segoe UI' 45 '#ffd65c' 245 540 1640 'center'
Draw-Rule $cv 290 790 1712 '#a77bff' 170 1.5
Draw-Text $cv 'Testi, immagini e disegni nel cielo di Second Life' 'Segoe UI' 26 '#e8eefc' 230 540 1734 'center'
Draw-Text $cv "Effetti $MID Animazioni $MID Timeline $MID Spettacoli automatici" 'Segoe UI' 24 '#e8eefc' 225 540 1776 'center'
Draw-Text $cv 'HUD + WEB CREATOR' 'Segoe UI' 24 '#59d8ff' 235 540 1822 'center'
Draw-Text $cv 'VERSIONE DEMO DISPONIBILE' 'Impact' 26 '#ff5a8a' 240 540 1854 'center'
Save-Jpg $cv (Join-Path $imgDir 'promo-story-1080x1920.jpg')

# ---------------------------------------------------------------- 5. Demo banner (1600 x 600)
$cv = New-Canvas 1600 600 77 0.95
Draw-Burst $cv 1370 270 175 '#ff5a8a' 110 9
Draw-Burst $cv 1170 180 105 '#ffd65c' 90 16
Draw-Burst $cv 1480 440 90 '#59d8ff' 75 26
$g = $cv.g
$left = New-Object System.Drawing.SolidBrush (C '#05060f' 185)
$g.FillRectangle($left, 0, 0, 1040, 600)
$left.Dispose()
Draw-Frame $cv '#ffd65c' 14 3

Draw-Text $cv 'VERSIONE DEMO' 'Impact' 92 '#ffd65c' 255 70 56 'left' $true
Draw-Text $cv 'Prova il sistema completo, con limiti chiari.' 'Segoe UI' 32 '#ffffff' 250 74 176
$lim = @(
  'Massimo 6 livelli e 10 elementi nella timeline',
  'Massimo 16 punti per figura (versione completa: fino a 64)',
  '1 solo progetto salvato nella libreria',
  'Nessuno spettacolo automatico programmato',
  'Texture PNG esportate con scritta DEMO'
)
$y = 244
foreach ($b in $lim) {
  Draw-Text $cv $BUL 'Segoe UI' 25 '#ff5a8a' 255 76 $y
  Draw-Text $cv $b 'Segoe UI' 25 '#e8eefc' 235 108 $y
  $y += 46
}
Draw-Text $cv 'La versione completa toglie tutti i limiti.' 'Segoe UI' 26 '#59d8ff' 240 74 528
Save-Jpg $cv (Join-Path $imgDir 'demo-banner-1600x600.jpg')

Write-Host 'Immagini commerciali generate.'
