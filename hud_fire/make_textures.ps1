Add-Type -AssemblyName System.Drawing
function C($r,$g,$b,$a=255){[Drawing.Color]::FromArgb($a,$r,$g,$b)}
function RR($x,$y,$w,$h,$r){$p=New-Object Drawing.Drawing2D.GraphicsPath;$a=$r*2;$p.AddArc($x,$y,$a,$a,180,90);$p.AddArc($x+$w-$a,$y,$a,$a,270,90);$p.AddArc($x+$w-$a,$y+$h-$a,$a,$a,0,90);$p.AddArc($x,$y+$h-$a,$a,$a,90,90);$p.CloseFigure();return $p}
function Pad($g,$x,$y,$w,$h,$c1,$c2,$bd,$gl,$r=12){$gp=RR ($x-2) ($y-2) ($w+4) ($h+4) ($r+2);$gb=New-Object Drawing.SolidBrush (C $gl.R $gl.G $gl.B 36);$g.FillPath($gb,$gp);$p=RR $x $y $w $h $r;$br=New-Object Drawing.Drawing2D.LinearGradientBrush (New-Object Drawing.Rectangle $x,$y,$w,$h),$c1,$c2,90;$g.FillPath($br,$p);$pn=New-Object Drawing.Pen $bd,1.5;$g.DrawPath($pn,$p);$hl=New-Object Drawing.Pen (C 255 255 255 45),1;$g.DrawLine($hl,$x+$r,$y+1,$x+$w-$r,$y+1);$gp.Dispose();$gb.Dispose();$p.Dispose();$br.Dispose();$pn.Dispose();$hl.Dispose()}
function Txt($g,$s,$x,$y,$w,$h,$sz,$col,$st=1,$al='Center'){$f=New-Object Drawing.Font 'Segoe UI',$sz,([Drawing.FontStyle]$st);$sf=New-Object Drawing.StringFormat;$sf.Alignment=$al;$sf.LineAlignment='Center';$br=New-Object Drawing.SolidBrush $col;$g.DrawString($s,$f,$br,(New-Object Drawing.RectangleF $x,$y,$w,$h),$sf);$f.Dispose();$br.Dispose();$sf.Dispose()}
$lf=Get-ChildItem @((Join-Path $PWD 'hud_fire'),([Environment]::GetFolderPath('Desktop'))) -Filter 'brand_logo.*' -File -ErrorAction SilentlyContinue|Select-Object -First 1
$lb=$null;$lr=$null
if($lf){$raw=New-Object Drawing.Bitmap $lf.FullName;$x0=$raw.Width;$y0=$raw.Height;$x1=0;$y1=0;for($yy=0;$yy-lt $raw.Height;$yy+=2){for($xx=0;$xx-lt $raw.Width;$xx+=2){$px=$raw.GetPixel($xx,$yy);$sum=$px.R+$px.G+$px.B;$isW=($px.R -gt 215 -and $px.G -gt 215 -and $px.B -gt 215);if($sum -gt 55 -and !$isW){if($xx-lt $x0){$x0=$xx};if($xx-gt $x1){$x1=$xx};if($yy-lt $y0){$y0=$yy};if($yy-gt $y1){$y1=$yy}}}};if($x1-gt $x0 -and $y1-gt $y0){$lb=$raw;$lr=New-Object Drawing.Rectangle $x0,$y0,($x1-$x0+1),($y1-$y0+1)}else{$raw.Dispose()}}
function DrawBrand($g,$x,$y,$w,$h){Pad $g $x $y $w $h (C 4 4 6) (C 10 8 6) (C 235 178 58) (C 255 190 60) 10;if($lb){$ar=$lr.Width/[float]$lr.Height;$dw=$w-10;$dh=$dw/$ar;if($dh-gt($h-6)){$dh=$h-6;$dw=$dh*$ar};$dx=$x+($w-$dw)/2;$dy=$y+($h-$dh)/2;$g.DrawImage($lb,(New-Object Drawing.Rectangle ([int]$dx),([int]$dy),([int]$dw),([int]$dh)),$lr,[Drawing.GraphicsUnit]::Pixel)}else{Txt $g 'ROCKK STYLE' $x $y $w $h 14 (C 255 214 92)}}
function MakeUI($out,$subT,$icL,$fxN,$ctN,$dT,$dS,$lang,$menu){
$b=New-Object Drawing.Bitmap 1024,512;$g=[Drawing.Graphics]::FromImage($b);$g.SmoothingMode='AntiAlias';$g.TextRenderingHint='AntiAliasGridFit';$g.InterpolationMode='HighQualityBicubic'
$g.FillRectangle((New-Object Drawing.Drawing2D.LinearGradientBrush (New-Object Drawing.Rectangle 0,0,1024,512),(C 8 10 16),(C 16 20 32),90),0,0,1024,512)
$g.DrawLine((New-Object Drawing.Pen (C 255 255 255 24),1),24,82,1000,82);DrawBrand $g 24 14 210 58
Txt $g 'FIRE IN THE SKY' 246 14 290 36 20 (C 250 250 255) 1 'Near';Txt $g $subT 248 49 290 22 8.5 (C 255 196 72) 1 'Near'
$d1=C 24 28 42;$d2=C 14 17 26;$bd=C 62 72 98;$lbl=if($lang -eq 'it'){'IT'}else{'EN'}
Pad $g 680 18 96 52 $d1 $d2 (C 80 200 245) (C 70 210 255) 10;Txt $g $lbl 680 18 70 52 11 (C 200 238 255)
$g.FillPolygon((New-Object Drawing.SolidBrush (C 140 220 255)),[Drawing.PointF[]]@((New-Object Drawing.PointF 750,40),(New-Object Drawing.PointF 762,40),(New-Object Drawing.PointF 756,49)))
Pad $g 786 18 56 52 $d1 $d2 $bd (C 160 180 220) 10;Txt $g '-' 786 16 56 52 18 (C 230 235 250)
Pad $g 852 18 56 52 $d1 $d2 $bd (C 160 180 220) 10;Txt $g '+' 852 17 56 52 16 (C 230 235 250)
Pad $g 918 18 82 52 (C 42 32 16) (C 24 18 10) (C 235 178 58) (C 255 200 70) 10;Txt $g $icL 918 18 82 52 10.5 (C 255 220 120)
$cols=@((C 255 204 68),(C 56 220 255),(C 65 238 175),(C 255 138 56),(C 178 120 255),(C 255 88 165))
$rx1=@(24,188,353,517,682,846)
for($i=0;$i-lt 6;$i++){$x=$rx1[$i];$ac=$cols[$i];Pad $g $x 98 154 132 (C 22 26 40) (C 13 16 25) (C $ac.R $ac.G $ac.B 130) $ac 14;$cx=$x+77;$cy=146;$pn=New-Object Drawing.Pen $ac,2.3;$sb=New-Object Drawing.SolidBrush $ac
if($i -eq 0){for($k=0;$k-lt 10;$k++){$a=$k*0.628;$g.DrawLine($pn,$cx,$cy,[float]($cx+22*[Math]::Cos($a)),[float]($cy+22*[Math]::Sin($a)))};$g.FillEllipse($sb,$cx-4,$cy-4,8,8)}
elseif($i -eq 1){$g.DrawEllipse($pn,$cx-20,$cy-20,40,40);$g.DrawEllipse((New-Object Drawing.Pen (C $ac.R $ac.G $ac.B 130),1.5),$cx-10,$cy-10,20,20);$g.FillEllipse($sb,$cx-3,$cy-3,6,6)}
elseif($i -eq 2){for($t=1;$t-lt 22;$t++){$a=$t*0.42;$r=2+$t*0.95;$g.FillEllipse($sb,[float]($cx+$r*[Math]::Cos($a)-2),[float]($cy+$r*[Math]::Sin($a)-2),4,4)}}
elseif($i -eq 3){foreach($dx in -18,-9,0,9,18){$g.DrawBezier($pn,$cx,$cy+20,$cx+$dx*0.3,$cy-8,$cx+$dx*0.8,$cy-18,$cx+$dx,$cy+4)}}
elseif($i -eq 4){foreach($ox in -16,0,16){$g.DrawLine($pn,$cx+$ox-8,$cy-14,$cx+$ox+8,$cy+14);$g.FillEllipse($sb,$cx+$ox+5,$cy+11,6,6)}}
else{foreach($mc in @(@(-11,5,(C 255 85 165)),@(11,5,(C 60 225 255)),@(0,-11,(C 255 210 70)))){$g.FillEllipse((New-Object Drawing.SolidBrush $mc[2]),$cx+$mc[0]-8,$cy+$mc[1]-8,16,16)}}
Txt $g $fxN[$i] $x 186 154 36 10 (C 238 242 252)}
$ct=@(@((C 22 72 48),(C 12 40 28),(C 64 225 140)),@((C 82 24 34),(C 46 14 20),(C 255 84 108)),@((C 78 56 18),(C 44 32 10),(C 255 204 72)),@((C 20 52 84),(C 12 30 52),(C 70 198 255)),@((C 48 30 62),(C 28 18 38),(C 195 115 235)))
$rx2=@(24,221,419,616,814)
for($i=0;$i-lt 5;$i++){$x=$rx2[$i];$ac=$ct[$i][2];Pad $g $x 248 186 112 $ct[$i][0] $ct[$i][1] $ac $ac 14;$cx=$x+93;$cy=284;$sb=New-Object Drawing.SolidBrush $ac;$pn=New-Object Drawing.Pen $ac,2.6
if($i -eq 0){$pts=[Drawing.PointF[]]@((New-Object Drawing.PointF ($cx-10),($cy-13)),(New-Object Drawing.PointF ($cx+14),$cy),(New-Object Drawing.PointF ($cx-10),($cy+13)));$g.FillPolygon($sb,$pts)}
elseif($i -eq 1){$g.FillRectangle($sb,$cx-11,$cy-11,22,22)}
elseif($i -eq 2){$pts=[Drawing.PointF[]]@(0..9|ForEach-Object{$r=if($_%2 -eq 0){15}else{6.5};$a=-1.5708+$_*0.6283;New-Object Drawing.PointF ($cx+$r*[Math]::Cos($a)),($cy+$r*[Math]::Sin($a))});$g.FillPolygon($sb,$pts)}
elseif($i -eq 3){$g.DrawLine($pn,$cx,$cy+12,$cx,$cy-12);$g.DrawLine($pn,$cx-10,$cy-2,$cx,$cy-12);$g.DrawLine($pn,$cx+10,$cy-2,$cx,$cy-12)}
else{$g.DrawLine($pn,$cx-10,$cy-10,$cx+10,$cy+10);$g.DrawLine($pn,$cx+10,$cy-10,$cx-10,$cy+10)}
Txt $g $ctN[$i] $x 312 186 36 11.5 (C 248 250 255)}
Pad $g 24 378 778 112 (C 210 145 28) (C 138 82 14) (C 255 218 110) (C 255 190 60) 16
Txt $g $dT 24 388 778 56 19 (C 255 252 240);Txt $g $dS 24 442 778 34 10 (C 255 240 198) 0
Pad $g 814 378 186 112 (C 20 44 66) (C 12 26 42) (C 72 198 240) (C 72 198 240) 16
Txt $g 'LINK PC' 814 390 186 52 13 (C 235 248 255);Txt $g 'ROCKK1|' 814 438 186 34 10 (C 135 218 245) 0
if($menu){Pad $g 636 74 140 104 (C 12 15 26) (C 8 10 18) (C 95 215 255) (C 70 210 255) 12;$itA=($lang -eq 'it');$ck=[char]0x2713;$dt=[char]0x00B7
Pad $g 642 80 128 44 (if($itA){C 58 44 18}else{C 24 30 48}) (if($itA){C 36 28 12}else{C 16 20 34}) (if($itA){C 255 204 72}else{C 60 72 100}) (C 255 204 72) 9
Txt $g (if($itA){"$ck IT $dt Italiano"}else{"  IT $dt Italiano"}) 642 80 128 44 10 (if($itA){C 255 228 140}else{C 220 230 245})
Pad $g 642 128 128 44 (if(!$itA){C 58 44 18}else{C 24 30 48}) (if(!$itA){C 36 28 12}else{C 16 20 34}) (if(!$itA){C 255 204 72}else{C 60 72 100}) (C 255 204 72) 9
Txt $g (if(!$itA){"$ck EN $dt English"}else{"  EN $dt English"}) 642 128 128 44 10 (if(!$itA){C 255 228 140}else{C 220 230 245})}
$b.Save($out,[Drawing.Imaging.ImageFormat]::Png);$g.Dispose();$b.Dispose()}
$dt=[char]0x00B7;$fi=@('ESPLOSIONE','ANELLO','SPIRALE','FONTANA','PIOGGIA','MULTICOLORE');$ci=@('AVVIA','STOP','FINALE','+10m CIELO','TOGLI CIELO')
$fe=@('BURST','RING','SPIRAL','FOUNTAIN','STAR RAIN','MULTICOLOR');$ce=@('PLAY','STOP','FINALE','+10m SKY','CLEAR SKY')
MakeUI (Join-Path $PWD 'hud_fire\fire_hud_ui_it.png') 'CONSOLE PIROTECNICA SL' 'ICONA' $fi $ci 'APRI DASHBOARD' "Show 15m $dt Scritte $dt Immagini $dt Disegno $dt Musica $dt Progetti" 'it' $false
MakeUI (Join-Path $PWD 'hud_fire\fire_hud_ui_en.png') 'PYRO STAGE CONSOLE' 'ICON' $fe $ce 'OPEN DASHBOARD' "15m Show $dt Sky Text $dt Image $dt Free Draw $dt Music $dt Projects" 'en' $false
MakeUI (Join-Path $PWD 'hud_fire\fire_hud_ui_it_menu.png') 'CONSOLE PIROTECNICA SL' 'ICONA' $fi $ci 'APRI DASHBOARD' "Show 15m $dt Scritte $dt Immagini $dt Disegno $dt Musica $dt Progetti" 'it' $true
MakeUI (Join-Path $PWD 'hud_fire\fire_hud_ui_en_menu.png') 'PYRO STAGE CONSOLE' 'ICON' $fe $ce 'OPEN DASHBOARD' "15m Show $dt Sky Text $dt Image $dt Free Draw $dt Music $dt Projects" 'en' $true
$ic=New-Object Drawing.Bitmap 512,512;$gi=[Drawing.Graphics]::FromImage($ic);$gi.SmoothingMode='AntiAlias';$gi.TextRenderingHint='AntiAliasGridFit';$gi.InterpolationMode='HighQualityBicubic'
$gi.FillRectangle((New-Object Drawing.SolidBrush (C 7 9 18)),0,0,512,512);Pad $gi 20 20 472 472 (C 18 20 30) (C 8 10 16) (C 255 204 72) (C 255 190 60) 56;DrawBrand $gi 44 58 424 134
$pn=New-Object Drawing.Pen (C 255 204 72),6;$sb=New-Object Drawing.SolidBrush (C 255 225 120);for($k=0;$k-lt 12;$k++){$a=$k*0.5236;$gi.DrawLine($pn,256,288,[float](256+64*[Math]::Cos($a)),[float](288+64*[Math]::Sin($a)))};$gi.FillEllipse($sb,240,272,32,32)
Txt $gi 'FIRE IN THE SKY' 30 384 452 74 23 (C 250 250 255);$ic.Save((Join-Path $PWD 'hud_fire\fire_hud_icon.png'),[Drawing.Imaging.ImageFormat]::Png);$gi.Dispose();$ic.Dispose();if($lb){$lb.Dispose()};'OK TEXTURE PULITE'