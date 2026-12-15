# Authentication backend

## Requirements

- Java 25
- Maven 3.6.3 or newer
- A MySQL database with the application's schema

## Run on Windows PowerShell

Set the MySQL `root` password in PowerShell before starting the backend. The
password prompt hides your input:

```powershell
$dbPassword = Read-Host "MySQL root password" -AsSecureString
$env:DB_PASSWORD = (New-Object System.Net.NetworkCredential('', $dbPassword)).Password
.\mvnw.cmd spring-boot:run
```

Email settings are optional for startup; set `MAIL_USERNAME` and `MAIL_PASSWORD`
to a Gmail App Password when email delivery is needed. The application reads
credentials from environment variables. Make sure MySQL is running and the
`cityspace_db` database and required tables exist before starting the backend.

Password reset requests, OTP verification, and password updates are handled by
the backend. Email verification, login, and password reset OTPs expire after
5 minutes, and new passwords are stored using BCrypt.
