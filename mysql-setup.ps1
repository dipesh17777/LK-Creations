$mysqlDir = Join-Path $env:LOCALAPPDATA 'Programs\MySQL\MySQL Workbench 8.0 CE'
if (Test-Path $mysqlDir) {
    Write-Host 'MySQL Workbench is already installed.'
} else {
    Write-Host 'MySQL is not installed yet. Install XAMPP or MySQL Server first, then run this script again after creating a database named aurasun_db.'
}

Write-Host ''
Write-Host 'Create a database named: aurasun_db'
Write-Host 'Then set these environment variables before running the backend:'
Write-Host '  DB_HOST=localhost'
Write-Host '  DB_USER=root'
Write-Host '  DB_PASSWORD=' 
Write-Host '  DB_NAME=aurasun_db'
