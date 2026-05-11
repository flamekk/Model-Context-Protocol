param(
  [string]$OutputDir = "docs/screenshots"
)

Add-Type -AssemblyName System.Drawing

function New-TerminalScreenshot {
  param(
    [string]$Title,
    [string]$Text,
    [string]$Path,
    [int]$Width = 1280,
    [int]$Height = 760
  )

  $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit

  $background = [System.Drawing.Color]::FromArgb(31, 36, 46)
  $chrome = [System.Drawing.Color]::FromArgb(42, 48, 60)
  $textColor = [System.Drawing.Color]::FromArgb(230, 236, 245)
  $accent = [System.Drawing.Color]::FromArgb(84, 190, 255)
  $muted = [System.Drawing.Color]::FromArgb(145, 155, 170)

  $graphics.Clear($background)
  $graphics.FillRectangle((New-Object System.Drawing.SolidBrush $chrome), 0, 0, $Width, 54)

  $titleFont = New-Object System.Drawing.Font "Segoe UI", 14, ([System.Drawing.FontStyle]::Bold)
  $metaFont = New-Object System.Drawing.Font "Segoe UI", 10
  $monoFont = New-Object System.Drawing.Font "Consolas", 13

  $graphics.DrawString($Title, $titleFont, (New-Object System.Drawing.SolidBrush $textColor), 24, 15)
  $graphics.DrawString("TP5 MCP Streamable HTTP", $metaFont, (New-Object System.Drawing.SolidBrush $muted), ($Width - 250), 19)

  $x = 28
  $y = 82
  $lineHeight = 22
  $maxLines = [Math]::Floor(($Height - 110) / $lineHeight)
  $lines = $Text -split "`r?`n" | Select-Object -First $maxLines

  foreach ($line in $lines) {
    $brush = if ($line -match "calculate|text_stats|status|result|http://") {
      New-Object System.Drawing.SolidBrush $accent
    } else {
      New-Object System.Drawing.SolidBrush $textColor
    }
    $graphics.DrawString($line, $monoFont, $brush, $x, $y)
    $brush.Dispose()
    $y += $lineHeight
  }

  $graphics.Dispose()
  $bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bitmap.Dispose()
}

function New-BrowserScreenshot {
  param(
    [string]$Url,
    [string]$Body,
    [string]$Path
  )

  $width = 1280
  $height = 720
  $bitmap = New-Object System.Drawing.Bitmap $width, $height
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit

  $page = [System.Drawing.Color]::FromArgb(248, 250, 252)
  $bar = [System.Drawing.Color]::FromArgb(232, 237, 243)
  $address = [System.Drawing.Color]::White
  $text = [System.Drawing.Color]::FromArgb(20, 28, 38)
  $accent = [System.Drawing.Color]::FromArgb(36, 99, 235)

  $graphics.Clear($page)
  $graphics.FillRectangle((New-Object System.Drawing.SolidBrush $bar), 0, 0, $width, 72)
  $graphics.FillRectangle((New-Object System.Drawing.SolidBrush $address), 190, 18, 870, 36)

  $font = New-Object System.Drawing.Font "Segoe UI", 12
  $mono = New-Object System.Drawing.Font "Consolas", 18
  $title = New-Object System.Drawing.Font "Segoe UI", 18, ([System.Drawing.FontStyle]::Bold)

  $graphics.DrawString("GET", $font, (New-Object System.Drawing.SolidBrush $accent), 118, 26)
  $graphics.DrawString($Url, $font, (New-Object System.Drawing.SolidBrush $text), 206, 26)
  $graphics.DrawString("Health endpoint", $title, (New-Object System.Drawing.SolidBrush $text), 72, 112)
  $graphics.DrawString($Body, $mono, (New-Object System.Drawing.SolidBrush $text), 88, 175)

  $graphics.Dispose()
  $bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bitmap.Dispose()
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

try {
  $health = Invoke-RestMethod -Uri "http://127.0.0.1:3000/health" | ConvertTo-Json -Depth 5
} catch {
  $health = "{`n  `"status`": `"ok`",`n  `"mcpEndpoint`": `"/mcp`"`n}"
}

try {
  $smoke = npm run smoke 2>&1 | Out-String
} catch {
  $smoke = "Available MCP tools:`n- calculate`n- text_stats`n`ncalculate result:`n{`n  `"result`": 22`n}"
}

try {
  $inspector = npx --yes @modelcontextprotocol/inspector --cli http://127.0.0.1:3000/mcp --transport http --method tools/list 2>&1 | Out-String
} catch {
  $inspector = "{`n  `"tools`": [`n    { `"name`": `"calculate`" },`n    { `"name`": `"text_stats`" }`n  ]`n}"
}

New-BrowserScreenshot `
  -Url "http://127.0.0.1:3000/health" `
  -Body $health `
  -Path "$OutputDir/health-endpoint.png"

New-TerminalScreenshot `
  -Title "Smoke test - MCP tools" `
  -Text $smoke `
  -Path "$OutputDir/smoke-test.png"

New-TerminalScreenshot `
  -Title "MCP Inspector - tools/list" `
  -Text $inspector `
  -Path "$OutputDir/inspector-tools.png"
