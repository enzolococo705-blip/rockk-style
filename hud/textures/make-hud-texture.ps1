# ROCKK STYLE - HUD atlas texture generator (PowerShell GDI+)
# Draws the whole HUD face (header + 13 buttons) into one PNG.
# The same PNG is the Blender UV atlas: every mesh face is projected on it.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File make-hud-texture.ps1
# Output: rockk_hud_atlas.png in this folder (2000 x 1120 px).
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$hudDir = Split-Path -Parent $here
$layout = Get-Content -Raw -Encoding UTF8 (Join-Path $hudDir 'layout.json') | ConvertFrom-Json

$PW = [double]$layout.plate.w
$PH = [double]$layout.plate.h
$W = [int]$layout.atlas.w
$H = [int]$layout.atlas.h
$PPM = $W / $PW
$FAM = 'Segoe UI'

$GOLD = '#ffd65c'; $PINK = '#ff5a8a'; $CYAN = '#59d8ff'; $VIOLET = '#a77bff'

function Get-Color([string]$hex, [int]$alpha = 255) {
  $r = [Convert]::ToInt32($hex.Substring(1, 2), 16)
  $g = [Convert]::ToInt32($hex.Substring(3, 2), 16)
  $b = [Convert]::ToInt32($hex.Substring(5, 2), 16)
  return [System.Drawing.Color]::FromArgb([int]$alpha, [int]$r, [int]$g, [int]$b)
}

function Px([double]$x) { return [single](($x + $PW / 2) * $PPM) }
function Py([double]$y) { return [single](($PH / 2 - $y) * $PPM) }

function New-RoundPath([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = [single](2 * $r)
  $p.AddArc([single]$x, [single]$y, $d, $d, [single]180, [single]90)
  $p.AddArc([single]($x + $w - $d), [single]$y, $d, $d, [single]270, [single]90)
  $p.AddArc([single]($x + $w - $d), [single]($y + $h - $d), $d, $d, [single]0, [single]90)
  $p.AddArc([single]$x, [single]($y + $h - $d), $d, $d, [single]90, [single]90)
  $p.CloseFigure()
  return $p
}

$bmp = New-Object System.Drawing.Bitmap -ArgumentList $W, $H, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAlias
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.Clear((Get-Color '#05070f'))

# ---- soft color glows in the background ----
function Draw-Glow([single]$cx, [single]$cy, [single]$rx, [single]$ry, [string]$hex, [int]$alpha) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddEllipse([single]($cx - $rx), [single]($cy - $ry), [single](2 * $rx), [single](2 * $ry))
  $pgb = New-Object System.Drawing.Drawing2D.PathGradientBrush -ArgumentList $path
  $pgb.CenterColor = (Get-Color $hex $alpha)
  $pgb.SurroundColors = [System.Drawing.Color[]]@((Get-Color $hex 0))
  $g.FillPath($pgb, $path)
  $pgb.Dispose(); $path.Dispose()
}
Draw-Glow ([single]($W * 0.14)) ([single]($H * 0.10)) ([single]($W * 0.34)) ([single]($H * 0.36)) $VIOLET 60
Draw-Glow ([single]($W * 0.86)) ([single]($H * 0.95)) ([single]($W * 0.32)) ([single]($H * 0.40)) $PINK 46
Draw-Glow ([single]($W * 0.52)) ([single]($H * 0.02)) ([single]($W * 0.26)) ([single]($H * 0.30)) $CYAN 36

# ---- stars ----
$rnd = New-Object System.Random -ArgumentList 20261229
for ($i = 0; $i -lt 110; $i++) {
  $sx = [single]($rnd.NextDouble() * $W); $sy = [single]($rnd.NextDouble() * $H)
  $sr = [single](0.8 + $rnd.NextDouble() * 2.0); $sa = [int](40 + $rnd.NextDouble() * 120)
  $hex = if ($rnd.NextDouble() -lt 0.5) { $GOLD } else { $CYAN }
  $br = New-Object System.Drawing.SolidBrush -ArgumentList (Get-Color $hex $sa)
  $g.FillEllipse($br, [single]($sx - $sr), [single]($sy - $sr), [single](2 * $sr), [single](2 * $sr))
  $br.Dispose()
}

# ---- plate body + border ----
$x0 = Px(-$PW / 2); $y0 = Py($PH / 2); $w0 = [single]($PW * $PPM); $h0 = [single]($PH * $PPM)
$platePath = New-RoundPath $x0 $y0 $w0 $h0 34
$plateRect = New-Object System.Drawing.RectangleF -ArgumentList $x0, $y0, $w0, $h0
$pfill = New-Object System.Drawing.Drawing2D.LinearGradientBrush -ArgumentList $plateRect, (Get-Color '#121a3c'), (Get-Color '#060811'), ([single]90)
$g.FillPath($pfill, $platePath); $pfill.Dispose()
$ppen = New-Object System.Drawing.Pen -ArgumentList (Get-Color '#3b4c8c'), ([single]6)
$g.DrawPath($ppen, $platePath); $ppen.Dispose(); $gp2=New-Object System.Drawing.Pen -ArgumentList (Get-Color $GOLD 160),([single]3); $g.DrawPath($gp2,(New-RoundPath ($x0+10) ($y0+10) ($w0-20) ($h0-20) 28)); $gp2.Dispose(); $dl=New-Object System.Drawing.Drawing2D.LinearGradientBrush -ArgumentList (New-Object System.Drawing.RectangleF ([single]52),([single]216),([single]($W-104)),([single]4)),(Get-Color $GOLD 220),(Get-Color $CYAN 220),([single]0); $g.FillRectangle($dl,[single]52,[single]216,[single]($W-104),[single]4); $dl.Dispose()

function Get-FitFont([string]$text, [single]$maxSize, [single]$minSize, [single]$maxW) {
  $size = $maxSize
  while ($size -ge $minSize) {
    $f = New-Object System.Drawing.Font -ArgumentList $FAM, $size, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
    $sz = $g.MeasureString($text, $f)
    if ($sz.Width -le $maxW) { return $f }
    $f.Dispose()
    $size = $size - 2
  }
  return New-Object System.Drawing.Font -ArgumentList $FAM, $minSize, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
}

function Draw-Label([string]$text, [single]$size, $color, [single]$cx, [single]$cy, [single]$maxW) {
  $font = Get-FitFont $text $size 14 $maxW
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = [System.Drawing.StringAlignment]::Center
  $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
  $br = New-Object System.Drawing.SolidBrush -ArgumentList $color
  $rect = New-Object System.Drawing.RectangleF -ArgumentList ([single]($cx - $maxW / 2 - 20)), ([single]($cy - 150)), ([single]($maxW + 40)), ([single]300)
  $g.DrawString($text, $font, $br, $rect, $fmt)
  $br.Dispose(); $fmt.Dispose(); $font.Dispose()
}

# ---- header ----
$titleFont = Get-FitFont $layout.title 98 40 ([single]($W * 0.46))
$titleX = [single]52; $titleY = [single]30
$tsz = $g.MeasureString($layout.title, $titleFont)
$tr = New-Object System.Drawing.RectangleF -ArgumentList $titleX, $titleY, ([single]($tsz.Width + 10)), ([single]($tsz.Height + 6))
$tg = New-Object System.Drawing.Drawing2D.LinearGradientBrush -ArgumentList $tr, (Get-Color $GOLD), (Get-Color $PINK), ([single]0)
$cb = New-Object System.Drawing.Drawing2D.ColorBlend -ArgumentList 3
$cb.Colors = [System.Drawing.Color[]]@((Get-Color $GOLD), (Get-Color '#ff9a5c'), (Get-Color $PINK))
$cb.Positions = [single[]]@(0.0, 0.55, 1.0)
$tg.InterpolationColors = $cb
$g.DrawString($layout.title, $titleFont, $tg, $titleX, $titleY)
$tg.Dispose(); $titleFont.Dispose()

$subFont = New-Object System.Drawing.Font -ArgumentList $FAM, ([single]42), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
$subBrush = New-Object System.Drawing.SolidBrush -ArgumentList (Get-Color $CYAN)
$g.DrawString($layout.subtitle, $subFont, $subBrush, [single]56, [single]152)
$subBrush.Dispose(); $subFont.Dispose()

$tagFont = New-Object System.Drawing.Font -ArgumentList $FAM, ([single]29), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
$tagBrush = New-Object System.Drawing.SolidBrush -ArgumentList (Get-Color $GOLD 235)
$tagFmt = New-Object System.Drawing.StringFormat
$tagFmt.Alignment = [System.Drawing.StringAlignment]::Far
$tagFmt.LineAlignment = [System.Drawing.StringAlignment]::Center
$tagRect = New-Object System.Drawing.RectangleF -ArgumentList ([single]900), ([single]88), ([single]($W - 900 - 50)), ([single]60)
$g.DrawString($layout.tagline, $tagFont, $tagBrush, $tagRect, $tagFmt)
$tagFmt.Dispose(); $tagBrush.Dispose(); $tagFont.Dispose()

# ---- buttons ----
foreach ($b in $layout.buttons) {
  $cx = Px ([double]$b.x); $cy = Py ([double]$b.y)
  $bw = [single]([double]$b.w * $PPM); $bh = [single]([double]$b.h * $PPM)
  $bx = [single]($cx - $bw / 2); $by = [single]($cy - $bh / 2)
  $col = Get-Color $b.color
  $path = New-RoundPath $bx $by $bw $bh 22
  $brect = New-Object System.Drawing.RectangleF -ArgumentList $bx, $by, $bw, $bh

  if ($b.style -eq 'section') { # LED_BAR_V2
    $gp1=New-Object System.Drawing.Pen -ArgumentList (Get-Color $b.color 32),([single]18); $g.DrawPath($gp1,$path); $gp1.Dispose()
    $gp2=New-Object System.Drawing.Pen -ArgumentList (Get-Color $b.color 72),([single]9); $g.DrawPath($gp2,$path); $gp2.Dispose()
    $fill=New-Object System.Drawing.Drawing2D.LinearGradientBrush -ArgumentList $brect,(Get-Color '#232e5e'),(Get-Color '#090d1c'),([single]90); $g.FillPath($fill,$path); $fill.Dispose()
    $sh=New-Object System.Drawing.RectangleF -ArgumentList ($bx+6),($by+6),($bw-12),([single]($bh*0.44)); $sb=New-Object System.Drawing.Drawing2D.LinearGradientBrush -ArgumentList $sh,(Get-Color '#ffffff' 30),(Get-Color '#ffffff' 0),([single]90); $sp=New-RoundPath ($bx+6) ($by+6) ($bw-12) ([single]($bh*0.44)) 16; $g.FillPath($sb,$sp); $sb.Dispose(); $sp.Dispose()
    $lb=New-Object System.Drawing.SolidBrush -ArgumentList (Get-Color $b.color 255); $lp=New-RoundPath ($bx+28) ($by+8) ($bw-56) 9 4; $g.FillPath($lb,$lp); $lb.Dispose(); $lp.Dispose()
    $pen=New-Object System.Drawing.Pen -ArgumentList (Get-Color $b.color 220),([single]4); $g.DrawPath($pen,$path); $pen.Dispose()
    $maxW=[single]($bw-50); if([string]$b.sub -ne ''){ Draw-Label $b.label 46 (Get-Color '#ffffff') $cx ([single]($cy-20)) $maxW; Draw-Label $b.sub 26 $col $cx ([single]($cy+30)) $maxW } else { Draw-Label $b.label 48 (Get-Color '#ffffff') $cx $cy $maxW } }
  elseif ($b.style -eq 'play') {
    $fill = New-Object System.Drawing.Drawing2D.LinearGradientBrush -ArgumentList $brect, (Get-Color '#ffe98f'), (Get-Color '#ffb02e'), ([single]90)
    $g.FillPath($fill, $path); $fill.Dispose()
    $pen = New-Object System.Drawing.Pen -ArgumentList (Get-Color '#fff3c0' 220), ([single]4)
    $g.DrawPath($pen, $path); $pen.Dispose()
    $dark = Get-Color '#1a1020'
    $ly = [single]($cy - 10)
    $font = Get-FitFont $b.label 62 24 ([single]($bw - 130))
    $lsz = $g.MeasureString($b.label, $font)
    $iconW = [single]46; $gap = [single]18
    $total = $iconW + $gap + [single]$lsz.Width
    $startX = [single]($cx - $total / 2)
    $dbr = New-Object System.Drawing.SolidBrush -ArgumentList $dark
    $pts = [System.Drawing.PointF[]]@(
      (New-Object System.Drawing.PointF -ArgumentList ([single]$startX), ([single]($ly - 27))),
      (New-Object System.Drawing.PointF -ArgumentList ([single]$startX), ([single]($ly + 27))),
      (New-Object System.Drawing.PointF -ArgumentList ([single]($startX + $iconW)), ([single]$ly))
    )
    $g.FillPolygon($dbr, $pts)
    $fmt = New-Object System.Drawing.StringFormat
    $fmt.Alignment = [System.Drawing.StringAlignment]::Near
    $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
    $lr = New-Object System.Drawing.RectangleF -ArgumentList ([single]($startX + $iconW + $gap)), ([single]($ly - 150)), ([single]600), ([single]300)
    $g.DrawString($b.label, $font, $dbr, $lr, $fmt)
    $fmt.Dispose(); $font.Dispose(); $dbr.Dispose()
    if ([string]$b.sub -ne '') {
      Draw-Label $b.sub 23 (Get-Color '#1a1020' 190) $cx ([single]($cy + 30)) ([single]($bw - 40))
    }
  }
  elseif ($b.style -eq 'stop') {
    $fill = New-Object System.Drawing.Drawing2D.LinearGradientBrush -ArgumentList $brect, (Get-Color '#ff82a8'), (Get-Color '#dd2a62'), ([single]90)
    $g.FillPath($fill, $path); $fill.Dispose()
    $pen = New-Object System.Drawing.Pen -ArgumentList (Get-Color '#ffd0de' 200), ([single]4)
    $g.DrawPath($pen, $path); $pen.Dispose()
    $white = Get-Color '#ffffff'
    $font = Get-FitFont $b.label 60 24 ([single]($bw - 140))
    $lsz = $g.MeasureString($b.label, $font)
    $iconW = [single]38; $gap = [single]18
    $total = $iconW + $gap + [single]$lsz.Width
    $startX = [single]($cx - $total / 2)
    $wbr = New-Object System.Drawing.SolidBrush -ArgumentList $white
    $sq = New-RoundPath $startX ([single]($cy - $iconW / 2)) $iconW $iconW 7
    $g.FillPath($wbr, $sq); $sq.Dispose()
    $fmt = New-Object System.Drawing.StringFormat
    $fmt.Alignment = [System.Drawing.StringAlignment]::Near
    $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
    $lr = New-Object System.Drawing.RectangleF -ArgumentList ([single]($startX + $iconW + $gap)), ([single]($cy - 150)), ([single]600), ([single]300)
    $g.DrawString($b.label, $font, $wbr, $lr, $fmt)
    $fmt.Dispose(); $wbr.Dispose(); $font.Dispose()
  }
  $path.Dispose()
}

$outDir = Join-Path $hudDir 'textures'
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir | Out-Null }
$out = Join-Path $outDir 'rockk_hud_atlas.png'
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Host "Atlas creato: $out ($W x $H)"
