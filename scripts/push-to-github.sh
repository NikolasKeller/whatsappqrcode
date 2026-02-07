#!/bin/bash

echo "🚀 GitHub Repository Setup Script"
echo "=================================="
echo ""

# Check if git is installed
if ! command -v git &> /dev/null; then
    echo "❌ Error: Git is not installed"
    echo "Please install git first:"
    echo "  Ubuntu/Debian: sudo apt-get install git"
    echo "  macOS: brew install git"
    exit 1
fi

echo "✅ Git found: $(git --version)"
echo ""

# Get GitHub repository URL
echo "📝 Enter your GitHub repository URL"
echo "   Example: https://github.com/yourusername/openclaw-whatsapp-qr.git"
echo "   Or: git@github.com:yourusername/openclaw-whatsapp-qr.git"
read -p "Repository URL: " REPO_URL

if [ -z "$REPO_URL" ]; then
    echo "❌ Error: Repository URL cannot be empty"
    exit 1
fi

# Go to root directory
cd "$(dirname "$0")/.."

echo ""
echo "🔧 Setting up git repository..."

# Initialize git if not already initialized
if [ ! -d ".git" ]; then
    git init
    echo "✅ Git repository initialized"
else
    echo "✅ Git repository already exists"
fi

# Create .gitignore
cat > .gitignore << 'EOF'
# Node modules
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Python
venv/
__pycache__/
*.py[cod]
*$py.class
*.so
.Python
env/
build/
dist/
*.egg-info/

# Environment variables
.env
.env.local

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Logs
logs/
*.log

# OpenClaw credentials (IMPORTANT - don't commit these!)
.openclaw/
credentials/

# Temporary files
*.tmp
*.bak
EOF

echo "✅ .gitignore created"

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: OpenClaw WhatsApp QR automation" 2>/dev/null || echo "ℹ️  No changes to commit or already committed"

# Add remote
git remote remove origin 2>/dev/null
git remote add origin "$REPO_URL"

echo ""
echo "🌍 Remote added: $REPO_URL"
echo ""

# Check if main or master branch
BRANCH=$(git branch --show-current)
if [ -z "$BRANCH" ]; then
    BRANCH="main"
    git checkout -b main 2>/dev/null || git branch -M main
fi

echo "📤 Pushing to GitHub..."
echo ""

# Push to GitHub
git push -u origin "$BRANCH"

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Successfully pushed to GitHub!"
    echo ""
    echo "🔗 Your repository: ${REPO_URL%.git}"
    echo ""
    echo "📋 Next steps:"
    echo "   1. Visit your GitHub repository"
    echo "   2. Add a description and topics"
    echo "   3. Share with others!"
    echo ""
else
    echo ""
    echo "❌ Push failed. Common issues:"
    echo ""
    echo "1. Authentication required:"
    echo "   - For HTTPS: You may need a Personal Access Token"
    echo "   - For SSH: Make sure your SSH key is added to GitHub"
    echo ""
    echo "2. Repository doesn't exist:"
    echo "   - Create it on GitHub first: https://github.com/new"
    echo ""
    echo "3. Permission denied:"
    echo "   - Make sure you have write access to the repository"
    echo ""
    echo "To retry manually:"
    echo "   git push -u origin $BRANCH"
    echo ""
fi
