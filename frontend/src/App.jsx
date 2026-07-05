import { useState } from 'react'
import UploadPage from './pages/UploadPage'
import ConfirmPage from './pages/ConfirmPage'
import DashboardPage from './pages/DashboardPage'

// Three-step flow:
// 1. upload   -> user drops CSV, we detect columns
// 2. confirm  -> user verifies/corrects the column mapping
// 3. dashboard -> full health report rendered

export default function App() {
  const [step, setStep] = useState('upload')
  const [file, setFile] = useState(null)
  const [uploadResult, setUploadResult] = useState(null)
  const [report, setReport] = useState(null)

  if (step === 'upload') {
    return (
      <UploadPage
        onUploaded={(f, result) => {
          setFile(f)
          setUploadResult(result)
          setStep('confirm')
        }}
      />
    )
  }

  if (step === 'confirm') {
    return (
      <ConfirmPage
        file={file}
        uploadResult={uploadResult}
        onAnalyzed={(data) => {
          setReport(data)
          setStep('dashboard')
        }}
        onBack={() => setStep('upload')}
      />
    )
  }

  return (
    <DashboardPage
      report={report}
      onReset={() => {
        setStep('upload')
        setFile(null)
        setUploadResult(null)
        setReport(null)
      }}
    />
  )
}
