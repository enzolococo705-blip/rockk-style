Add-Type -AssemblyName System.Drawing
function C($r,$g,$b,$a=255){[Drawing.Color]::FromArgb($a,$r,$g,$b)}
function Fnt($sz,$st=1){New-Object Drawing.Font('Segoe UI',[float]$sz,([Drawing.FontStyle]$st),[Drawing.GraphicsUnit]::Point)}
function RR($x,$y,$w,$h,$r){$p=New-Object Drawing.Drawing2D.GraphicsPath;$a=$r*2;$p.AddArc($x,$y,$a,$a,180,90);$p.AddArc($x+$w-$a,$y,$a,$a,270,90);$p.AddArc($x+$w-$a,$y+$h-$a,$a,$a,0,90);$p.AddArc($x,$y+$h-$a,$a,$a,90,90);$p.CloseFigure();return $p}
function Pad($g,$x,$y,$w,$h,$c1,$c2,$bd,$r=12){$p=RR $x $y $w $h $r;$br=New-Object Drawing.Drawing2D.LinearGradientBrush (New-Object Drawing.Rectangle $x,$y,$w,$h),$c1,$c2,90;$g.FillPath($br,$p);$pn=New-Object Drawing.Pen $bd,1.5;$g.DrawPath($pn,$p);$p.Dispose();$br.Dispose();$pn.Dispose()}
function Txt($g,$s,$x,$y,$w,$h,$sz,$col,$st=1,$al='Center'){$f=Fnt $sz $st;$sf=New-Object Drawing.StringFormat;$sf.Alignment=$al;$sf.LineAlignment='Center';$br=New-Object Drawing.SolidBrush $col;$g.DrawString($s,$f,$br,(New-Object Drawing.RectangleF $x,$y,$w,$h),$sf);$f.Dispose();$br.Dispose();$sf.Dispose()}
$lf=Get-ChildItem @((Join-Path $PWD 'hud_fire'),([Environment]::GetFolderPath('Desktop'))) -Filter 'brand_logo.*' -File -ErrorAction SilentlyContinue|Select-Object -First 1
$lb=$null;$lr=$null
if($lf){$raw=New-Object Drawing.Bitmap $lf.FullName;$x0=$raw.Width;$y0=$raw.Height;$x1=0;$y1=0;for($yy=0;$yy-lt $raw.Height;$yy+=2){for($xx=0;$xx-lt $raw.Width;$xx+=2){$px=$raw.GetPixel($xx,$yy);$sum=$px.R+$px.G+$px.B;$isW=($px.R -gt 215 -and $px.G -gt 215 -and $px.B -gt 215);if($sum -gt 55 -and !$isW){if($xx-lt $x0){$x0=$xx};if($xx-gt $x1){$x1=$xx};if($yy-lt $y0){$y0=$yy};if($yy-gt $y1){$y1=$yy}}}};if($x1-gt $x0 -and $y1-gt $y0){$lb=$raw;$lr=New-Object Drawing.Rectangle $x0,$y0,($x1-$x0+1),($y1-$y0+1)}else{$raw.Dispose()}}
function MakeSide($out,$tag,$tCol){
$b=New-Object Drawing.Bitmap 1024,512;$g=[Drawing.Graphics]::FromImage($b);$g.SmoothingMode='AntiAlias';$g.TextRenderingHint='AntiAliasGridFit';$g.InterpolationMode='HighQualityBicubic'
$g.FillRectangle((New-Object Drawing.Drawing2D.LinearGradientBrush (New-Object Drawing.Rectangle 0,0,1024,512),(C 10 10 13),(C 22 22 27),90),0,0,1024,512)
for($y=0;$y-lt 512;$y+=4){$g.DrawLine((New-Object Drawing.Pen (C 255 255 255 5),1),0,$y,1024,$y)}
foreach($fw in @(@(170,256,105,(C 216 184 116 55)),@(854,256,105,(C 216 184 116 55)))){$cx=$fw[0];$cy=$fw[1];$rad=$fw[2];$cl=$fw[3];$pn=New-Object Drawing.Pen $cl,1.4;$sb=New-Object Drawing.SolidBrush $cl;for($k=0;$k-lt 16;$k++){$a=$k*0.3927;$g.DrawLine($pn,$cx,$cy,[float]($cx+$rad*[Math]::Cos($a)),[float]($cy+$rad*[Math]::Sin($a)))};$g.FillEllipse($sb,$cx-4,$cy-4,8,8)}
$g.DrawRectangle((New-Object Drawing.Pen (C 216 184 116 165),2.5),20,20,984,472);$g.DrawRectangle((New-Object Drawing.Pen (C 216 184 116 65),1),32,32,960,448)
Pad $g 382 44 260 76 (C 8 8 10) (C 15 15 18) (C 195 164 102 150) 10
if($lb){$ar=$lr.Width/[float]$lr.Height;$dw=236;$dh=$dw/$ar;if($dh-gt 64){$dh=64;$dw=$dh*$ar};$g.DrawImage($lb,(New-Object Drawing.Rectangle ([int](512-$dw/2)),([int](82-$dh/2)),([int]$dw),([int]$dh)),$lr,[Drawing.GraphicsUnit]::Pixel)}else{Txt $g 'ROCKK STYLE' 382 44 260 76 16 (C 228 198 134)}
Txt $g 'FIRE IN THE SKY' 160 156 704 88 36 (C 248 244 234)
$dt=[char]0x00B7; Txt $g "SL PYROTECHNIC CREATOR $dt 3D HUD" 180 242 664 36 12 (C 216 184 116) 0
Pad $g 312 318 400 66 (C 18 18 22) (C 10 10 13) $tCol 12; Txt $g $tag 312 318 400 66 14 $tCol
Txt $g "HUD + RECEIVER $dt LUXURY EDITION" 160 418 704 36 10 (C 175 172 166) 0
$b.Save($out,[Drawing.Imaging.ImageFormat]::Png);$g.Dispose();$b.Dispose()}
MakeSide (Join-Path $PWD 'commercial\box_3d\box_sides_ui.png') 'PREMIUM EDITION' (C 228 198 134)
MakeSide (Join-Path $PWD 'commercial\box_3d\box_sides_demo.png') 'FREE DEMO EDITION' (C 205 212 224)
$tp=New-Object Drawing.Bitmap 1024,1024;$gt=[Drawing.Graphics]::FromImage($tp);$gt.SmoothingMode='AntiAlias';$gt.TextRenderingHint='AntiAliasGridFit'
$gt.FillRectangle((New-Object Drawing.Drawing2D.LinearGradientBrush (New-Object Drawing.Rectangle 0,0,1024,1024),(C 10 10 13),(C 22 22 27),45),0,0,1024,1024)
$gt.DrawRectangle((New-Object Drawing.Pen (C 216 184 116 185),4),28,28,968,968);$gt.DrawRectangle((New-Object Drawing.Pen (C 216 184 116 70),1.5),44,44,936,936)
$pn=New-Object Drawing.Pen (C 216 184 116 42),2;for($k=0;$k-lt 24;$k++){$a=$k*0.2618;$gt.DrawLine($pn,512,512,[float](512+360*[Math]::Cos($a)),[float](512+360*[Math]::Sin($a)))}
Txt $gt 'FIRE IN THE SKY' 160 82 704 66 20 (C 242 232 208); Txt $gt 'ROCKK STYLE' 160 874 704 66 15 (C 205 176 116)
$tp.Save((Join-Path $PWD 'commercial\box_3d\box_top_ui.png'),[Drawing.Imaging.ImageFormat]::Png);$gt.Dispose();$tp.Dispose()
$rb=New-Object Drawing.Bitmap 512,512;$gr=[Drawing.Graphics]::FromImage($rb)
$gr.FillRectangle((New-Object Drawing.Drawing2D.LinearGradientBrush (New-Object Drawing.Rectangle 0,0,512,512),(C 178 142 82),(C 234 206 150),0),0,0,512,512)
$gr.FillRectangle((New-Object Drawing.SolidBrush (C 250 238 208 90)),0,20,512,12);$gr.FillRectangle((New-Object Drawing.SolidBrush (C 250 238 208 90)),0,480,512,12)
for($y=0;$y-lt 512;$y+=4){$gr.DrawLine((New-Object Drawing.Pen (C 255 255 255 16),1),0,$y,512,$y)}
$rb.Save((Join-Path $PWD 'commercial\box_3d\ribbon_satin_gold.png'),[Drawing.Imaging.ImageFormat]::Png);$gr.Dispose();$rb.Dispose();if($lb){$lb.Dispose()};'OK PALETTE ELEGANTE CREATA!'