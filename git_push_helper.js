const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

async function run() {
  const downloadUrl = 'https://github.com/git-for-windows/git/releases/download/v2.45.2.windows.1/MinGit-2.45.2-64-bit.zip';
  const zipPath = 'C:\\Users\\RenaldoPontoh\\Downloads\\MinGit.zip';
  const extractPath = 'C:\\Users\\RenaldoPontoh\\Downloads\\MinGit';
  const gitExe = path.join(extractPath, 'cmd', 'git.exe');

  console.log('Starting MinGit download...');
  
  // Use PowerShell to download MinGit
  try {
    if (!fs.existsSync(zipPath)) {
      execSync(`powershell -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri '${downloadUrl}' -OutFile '${zipPath}'"`, { stdio: 'inherit' });
      console.log('MinGit downloaded successfully.');
    } else {
      console.log('MinGit.zip already exists.');
    }

    // Extract MinGit
    if (!fs.existsSync(gitExe)) {
      console.log('Extracting MinGit...');
      if (!fs.existsSync(extractPath)) {
        fs.mkdirSync(extractPath, { recursive: true });
      }
      execSync(`powershell -Command "Expand-Archive -Path '${zipPath}' -DestinationPath '${extractPath}' -Force"`, { stdio: 'inherit' });
      console.log('MinGit extracted successfully.');
    } else {
      console.log('MinGit already extracted.');
    }

    // Verify git works
    const version = execSync(`"${gitExe}" --version`).toString().trim();
    console.log('Verified Git Version:', version);

    // Now run git commands to initialize and push the repository
    const projectDir = 'c:\\Users\\RenaldoPontoh\\git\\Playwright\\speedwork';
    
    // Check if git is already initialized
    const gitDir = path.join(projectDir, '.git');
    if (!fs.existsSync(gitDir)) {
      console.log('Initializing git repository...');
      execSync(`"${gitExe}" init`, { cwd: projectDir, stdio: 'inherit' });
    }

    // Configure local git user if not set
    try {
      execSync(`"${gitExe}" config user.name "Renaldo Pontoh"`, { cwd: projectDir, stdio: 'inherit' });
      execSync(`"${gitExe}" config user.email "renaldo.pontoh@gmail.com"`, { cwd: projectDir, stdio: 'inherit' });
    } catch (e) {
      console.error('Failed to configure user details:', e.message);
    }

    console.log('Adding files...');
    execSync(`"${gitExe}" add .`, { cwd: projectDir, stdio: 'inherit' });

    console.log('Committing changes...');
    try {
      execSync(`"${gitExe}" commit -m "feat: migrate speedwork regression suite to Playwright and configure Jenkins CI"`, { cwd: projectDir, stdio: 'inherit' });
    } catch (e) {
      console.log('Commit might already be up-to-date or nothing to commit.');
    }

    console.log('Setting remote URL...');
    try {
      execSync(`"${gitExe}" remote remove origin`, { cwd: projectDir, stdio: 'ignore' });
    } catch (e) {}
    execSync(`"${gitExe}" remote add origin https://github.com/aldopontoh/Playwright_speedwork.git`, { cwd: projectDir, stdio: 'inherit' });

    console.log('Renaming branch to main...');
    execSync(`"${gitExe}" branch -M main`, { cwd: projectDir, stdio: 'inherit' });

    console.log('Pushing to GitHub...');
    // Note: Push will prompt for authentication if credential helper or token is not configured.
    // Let's run push synchronously, if it needs a personal access token it will fail or wait.
    execSync(`"${gitExe}" push -u origin main`, { cwd: projectDir, stdio: 'inherit' });
    console.log('Push completed successfully!');

  } catch (err) {
    console.error('Operation failed:', err);
  }
}

run();
