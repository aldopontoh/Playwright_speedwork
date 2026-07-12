pipeline {
    agent any

    triggers {
        // Runs weekly on Sunday at midnight (0 0 * * 0)
        cron('0 0 * * 0')
    }

    environment {
        // Retrieve credentials securely from Jenkins credentials store
        ACCOUNT = credentials('speedwork-account')
        PASSWORD = credentials('speedwork-password')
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
                bat 'npx playwright install chromium'
            }
        }

        stage('Run Playwright Tests') {
            steps {
                bat 'npx playwright test --project=chromium --workers=1'
            }
        }
    }

    post {
        always {
            // Publish Playwright HTML report in Jenkins interface
            publishHTML(target: [
                allowMissing: true,
                alwaysLinkToLastBuild: true,
                keepAll: true,
                reportDir: 'playwright-report',
                reportFiles: 'index.html',
                reportName: 'Playwright HTML Report'
            ])
            // Archive screenshots and videos from failed tests
            archiveArtifacts artifacts: 'test-results/**/*', allowEmptyArchive: true
        }
    }
}
