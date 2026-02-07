# How to Push to GitHub

## Quick Method (Recommended)

### Step 1: Create Repository on GitHub

1. Go to https://github.com/new
2. Repository name: `openclaw-whatsapp-qr` (or your choice)
3. Description: "WhatsApp QR code automation for OpenClaw"
4. Choose **Public** or **Private**
5. **DO NOT** check "Initialize with README" (we already have files)
6. Click **Create repository**

### Step 2: Run the Push Script

```bash
chmod +x push-to-github.sh
./push-to-github.sh
```

The script will ask for your repository URL (copy it from GitHub).

Example URLs:
- HTTPS: `https://github.com/yourusername/openclaw-whatsapp-qr.git`
- SSH: `git@github.com:yourusername/openclaw-whatsapp-qr.git`

### Step 3: Done! 🎉

Your code is now on GitHub!

---

## Manual Method

If you prefer to do it manually:

### 1. Create GitHub Repository
- Go to https://github.com/new
- Create repo (don't initialize with README)

### 2. Run These Commands

```bash
# Initialize git
git init

# Add all files
git add .

# Create first commit
git commit -m "Initial commit: OpenClaw WhatsApp QR automation"

# Add your GitHub repository
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git

# Push to GitHub
git branch -M main
git push -u origin main
```

---

## Authentication Options

### Option 1: HTTPS (Easiest)

When pushing, GitHub will ask for:
- **Username:** your GitHub username
- **Password:** Use a **Personal Access Token** (not your GitHub password)

**To create a Personal Access Token:**
1. Go to https://github.com/settings/tokens
2. Click "Generate new token" → "Generate new token (classic)"
3. Name it: "OpenClaw Project"
4. Select scopes: ✅ `repo` (full control of private repositories)
5. Click "Generate token"
6. **Copy the token** (you won't see it again!)
7. Use this token as your password when pushing

### Option 2: SSH (More Secure)

**If you have SSH keys set up:**
```bash
git remote set-url origin git@github.com:YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

**If you DON'T have SSH keys:**
1. Generate SSH key:
```bash
ssh-keygen -t ed25519 -C "your_email@example.com"
```

2. Add to GitHub:
```bash
cat ~/.ssh/id_ed25519.pub
# Copy the output
```

3. Go to https://github.com/settings/keys
4. Click "New SSH key"
5. Paste your key
6. Save

---

## Troubleshooting

### "Authentication failed"
- Using HTTPS? Use Personal Access Token, not password
- Using SSH? Make sure your SSH key is added to GitHub

### "Repository not found"
- Create the repository on GitHub first
- Check the URL is correct

### "Permission denied"
- Make sure you own the repository
- Or have been added as a collaborator

### "refusing to merge unrelated histories"
```bash
git pull origin main --allow-unrelated-histories
git push -u origin main
```

---

## What Gets Pushed?

✅ **Included:**
- All source code files
- Documentation (README, TROUBLESHOOTING, etc.)
- Configuration files (package.json, requirements.txt)
- Scripts (start.sh, etc.)

❌ **Excluded (via .gitignore):**
- `node_modules/` (too large, anyone can reinstall)
- `venv/` (Python virtual environment)
- `.env` files (secrets)
- `.openclaw/` credentials (security!)
- IDE settings
- Logs

---

## After Pushing

### Make Your Repo Look Professional:

1. **Add topics** to your repo (click ⚙️ settings icon on GitHub):
   - `whatsapp`
   - `openclaw`
   - `qr-code`
   - `automation`
   - `nodejs`

2. **Add a description** (at the top of repo page)

3. **Enable GitHub Pages** (optional - to host the docs):
   - Settings → Pages
   - Source: Deploy from branch
   - Branch: main → /docs

4. **Add a license** (optional):
   - Click "Add file" → "Create new file"
   - Name it `LICENSE`
   - Choose MIT or your preferred license

5. **Star your own repo** ⭐ (why not!)

---

## Keeping GitHub Updated

After making changes:

```bash
git add .
git commit -m "Description of what you changed"
git push
```

That's it! Your changes are on GitHub.

---

## Common Commands Reference

```bash
# Check status
git status

# See what changed
git diff

# View commit history
git log --oneline

# Undo last commit (keep changes)
git reset --soft HEAD~1

# Discard all local changes
git reset --hard HEAD

# Pull latest from GitHub
git pull

# Clone your repo elsewhere
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
```
