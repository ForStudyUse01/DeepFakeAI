# PowerShell script to create GitHub repository and push code
# Requires GitHub Personal Access Token

param(
    [Parameter(Mandatory=$true)]
    [string]$RepoName,
    
    [Parameter(Mandatory=$true)]
    [string]$GitHubToken
)

$GitHubUser = "ForStudyUse01"
$RepoUrl = "https://api.github.com/user/repos"

# Create repository on GitHub
Write-Host "Creating repository '$RepoName' on GitHub..." -ForegroundColor Green

$body = @{
    name = $RepoName
    description = "Projects repository containing all project files"
    private = $false
    auto_init = $false
} | ConvertTo-Json

$headers = @{
    "Authorization" = "token $GitHubToken"
    "Accept" = "application/vnd.github.v3+json"
}

try {
    $response = Invoke-RestMethod -Uri $RepoUrl -Method Post -Headers $headers -Body $body -ContentType "application/json"
    Write-Host "Repository created successfully!" -ForegroundColor Green
    Write-Host "Repository URL: $($response.html_url)" -ForegroundColor Cyan
    
    # Add remote and push
    Write-Host "`nAdding remote and pushing code..." -ForegroundColor Green
    git remote add origin "https://$GitHubToken@github.com/$GitHubUser/$RepoName.git"
    git branch -M main
    git push -u origin main
    
    Write-Host "`nSuccess! Repository is now available at: $($response.html_url)" -ForegroundColor Green
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
    Write-Host "`nYou may need to create the repository manually on GitHub and then run:" -ForegroundColor Yellow
    Write-Host "  git remote add origin https://github.com/$GitHubUser/$RepoName.git" -ForegroundColor Yellow
    Write-Host "  git branch -M main" -ForegroundColor Yellow
    Write-Host "  git push -u origin main" -ForegroundColor Yellow
}

