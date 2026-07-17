param(
    [int]$Port = 8000
)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$listener = [System.Net.HttpListener]::new()
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()

Write-Host "Serving $root at $prefix"

while ($listener.IsListening) {
    try {
        $context = $listener.GetContext()
        $requestPath = [System.Uri]::UnescapeDataString($context.Request.Url.AbsolutePath)

        if ($requestPath -eq "/") {
            $requestPath = "/index.html"
        }

        $requestedFile = [System.IO.Path]::Combine($root, $requestPath.TrimStart("/"))

        if ([System.IO.File]::Exists($requestedFile)) {
            $bytes = [System.IO.File]::ReadAllBytes($requestedFile)
            $extension = [System.IO.Path]::GetExtension($requestedFile)
            $contentType = switch ($extension) {
                ".html" { "text/html; charset=utf-8" }
                ".css" { "text/css; charset=utf-8" }
                ".js" { "application/javascript; charset=utf-8" }
                ".png" { "image/png" }
                ".jpg" { "image/jpeg" }
                ".jpeg" { "image/jpeg" }
                ".svg" { "image/svg+xml" }
                ".json" { "application/json; charset=utf-8" }
                default { "application/octet-stream" }
            }

            $context.Response.ContentType = $contentType
            $context.Response.ContentLength64 = $bytes.Length
            $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            $context.Response.OutputStream.Close()
        }
        else {
            $responseBody = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $context.Response.StatusCode = 404
            $context.Response.ContentType = "text/plain; charset=utf-8"
            $context.Response.ContentLength64 = $responseBody.Length
            $context.Response.OutputStream.Write($responseBody, 0, $responseBody.Length)
            $context.Response.OutputStream.Close()
        }
    }
    catch {
        if (-not $listener.IsListening) { break }
    }
}

$listener.Stop()
$listener.Close()
