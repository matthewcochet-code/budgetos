@echo off
REM BudgetOS Auto-Deploy Script

echo [1/6] Configuring Git...
git config --global user.email "matthew@example.com"
git config --global user.name "Matthew"

echo [2/6] Removing old Git repo...
rmdir /s /q .git
timeout /t 1

echo [3/6] Initializing new Git repo...
git init

echo [4/6] Creating .gitignore...
(
  echo node_modules
  echo .next
  echo .env.local
  echo dist
  echo .env.*.local
) > .gitignore

echo [5/6] Adding files and committing...
git add .
git commit -m "Initial commit: BudgetOS project"
git branch -M main
git remote add origin https://github.com/matthewcochet-code/budgetos.git

echo [6/6] Pushing to GitHub...
git push -u origin main

echo.
echo ====================================
echo SUCCESS! Check your GitHub repo:
echo https://github.com/matthewcochet-code/budgetos
echo ====================================
pause