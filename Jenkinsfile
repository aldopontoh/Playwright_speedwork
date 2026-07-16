pipeline {
    agent any

    environment {
        MOZ_DISABLE_CONTENT_SANDBOX = '1'
    }

    triggers {
        // Berjalan otomatis setiap hari Minggu tengah malam
        cron('0 0 * * 0')
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                bat 'npm ci'
                // Mengunduh binary untuk chromium dan firefox sekaligus
                bat 'npx playwright install chromium firefox'
            }
        }

        stage('Run Playwright Tests') {
            steps {
                // Mengambil kredensial secara aman dari Jenkins Credentials Store
                withCredentials([usernamePassword(
                    credentialsId: 'speedwork-account', 
                    usernameVariable: 'ACCOUNT',
                    passwordVariable: 'PASSWORD'
                )]) {
                    
                    echo 'Running Regression Tests on Headless Google Chrome...'
                    bat 'npx playwright test tests/login.spec.ts --project=chromium --workers=1'
                    
                    echo 'Running Regression Tests on Headless Mozilla Firefox...'
                    bat 'npx playwright test tests/login.spec.ts --project=firefox --workers=1'
                    
                }
            }
        }
    }

    post {
        always {
            // Memublikasikan hasil Playwright HTML report ke UI Jenkins
            publishHTML([
                allowMissing: true,
                alwaysLinkToLastBuild: true,
                keepAll: true,
                reportDir: 'playwright-report',
                reportFiles: 'index.html',
                reportName: 'Playwright HTML Report'
            ])
            
            // Mengarsipkan screenshot, video, atau trace file jika ada test yang gagal
            archiveArtifacts artifacts: 'test-results/**/*', allowEmptyArchive: true
        }
    }
}
