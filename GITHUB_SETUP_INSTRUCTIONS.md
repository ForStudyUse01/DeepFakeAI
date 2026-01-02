# GitHub Repository Setup Instructions

## Option 1: Using PowerShell Script (Automated)

1. **Get a GitHub Personal Access Token:**
   - Go to GitHub.com → Settings → Developer settings → Personal access tokens → Tokens (classic)
   - Generate a new token with `repo` scope
   - Copy the token

2. **Run the setup script:**
   ```powershell
   cd C:\Users\ASUS\Projects
   .\setup_github.ps1 -RepoName "Projects" -GitHubToken "YOUR_TOKEN_HERE"
   ```

## Option 2: Manual Setup

### Step 1: Create Repository on GitHub

1. Go to https://github.com/ForStudyUse01
2. Click the "+" icon in the top right → "New repository"
3. Repository name: `Projects` (or any name you prefer)
4. Description: "Projects repository containing all project files"
5. Choose Public or Private
6. **DO NOT** initialize with README, .gitignore, or license (we already have these)
7. Click "Create repository"

### Step 2: Connect Local Repository to GitHub

After creating the repository, run these commands in PowerShell:

```powershell
cd C:\Users\ASUS\Projects

# Add the remote (replace REPO_NAME with your repository name)
git remote add origin https://github.com/ForStudyUse01/REPO_NAME.git

# Rename branch to main (if needed)
git branch -M main

# Push all files to GitHub
git push -u origin main
```

### Step 3: Verify

Visit your repository on GitHub to verify all files have been uploaded:
`https://github.com/ForStudyUse01/REPO_NAME`

## Troubleshooting

### If you get authentication errors:

1. **Use Personal Access Token:**
   ```powershell
   git remote set-url origin https://YOUR_TOKEN@github.com/ForStudyUse01/REPO_NAME.git
   git push -u origin main
   ```

2. **Or use SSH (if configured):**
   ```powershell
   git remote set-url origin git@github.com:ForStudyUse01/REPO_NAME.git
   git push -u origin main
   ```

### If the repository already exists:

If you need to update the remote URL:
```powershell
git remote remove origin
git remote add origin https://github.com/ForStudyUse01/REPO_NAME.git
git push -u origin main
```

