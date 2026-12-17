import { useState } from 'react'
import { countWords, formatDuration } from '../../domain/transcript'
import { useLiveTranscription } from '../../application/useLiveTranscription'
import { saveCerEntry } from '../../infrastructure/cerEntries'
import Icon from '../components/Icon'
import './transcription.css'

const imageTypes = 'image/jpeg,image/png,image/webp,image/gif'

export default function TranscriptionPage({ createSocket, audio, account, onLogout }) {
  const {
    phase,
    transcript,
    finalTranscript,
    interimTranscript,
    elapsed,
    notice,
    startCapture,
    stopCapture,
    copyTranscript,
    clearTranscript,
  } = useLiveTranscription({ createSocket, audio })
  const [isNewProduct, setIsNewProduct] = useState(false)
  const [productCode, setProductCode] = useState('')
  const [productName, setProductName] = useState('')
  const [custName, setCustName] = useState('')
  const [custContact, setCustContact] = useState('')
  const [salesPersonName, setSalesPersonName] = useState('')
  const [image, setImage] = useState(null)
  const [saveMessage, setSaveMessage] = useState('')
  const [saveError, setSaveError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const words = countWords(transcript)
  const formattedTime = formatDuration(elapsed)
  const staffList = account?.staffList ?? []

  async function handleSubmit(event) {
    event.preventDefault()
    setSaveMessage('')
    setSaveError('')

    if (phase !== 'idle') {
      setSaveError('Stop the recording before saving the entry.')
      return
    }
    if (!isNewProduct && !transcript.trim()) {
      setSaveError('Record a short description before saving.')
      return
    }
    if (!isNewProduct && !salesPersonName.trim()) {
      setSaveError('Choose a salesperson before saving.')
      return
    }
    const formData = new FormData()
    formData.append('isNewProduct', String(isNewProduct))
    formData.append(isNewProduct ? 'productName' : 'productCode', (isNewProduct ? productName : productCode).trim())
    if (!isNewProduct) {
      formData.append('salesPersonName', salesPersonName)
      formData.append('description', transcript.trim())
    } else {
      formData.append('custName', custName.trim())
      formData.append('custContact', custContact.trim())
    }
    if (isNewProduct && image) formData.append('image', image)

    setIsSaving(true)
    try {
      const result = await saveCerEntry(formData)
      setSaveMessage(`Entry saved. Exit category: ${result.data.exitCategory}.`)
      setProductCode('')
      setProductName('')
      setCustName('')
      setCustContact('')
      setSalesPersonName('')
      setImage(null)
      const imageInput = document.getElementById('product-image')
      if (imageInput) imageInput.value = ''
      clearTranscript()
    } catch (error) {
      setSaveError(error.message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Vox home"><span className="brand-mark"><Icon name="wave" size={19} /></span><span>GGS<span className="brand-dot">.</span></span></a>
        <div className="topbar-meta">
          <span className="topbar-label">FLOOR ENTRY</span>
          {account && <span className="floor-account-tag">Floor {account.floor}</span>}
          {onLogout && <button className="signout-button" type="button" onClick={onLogout}>Sign out</button>}
        </div>
      </header>

      <main className="workspace entry-workspace" id="home">
        <section className="intro">
          <div className="eyebrow"><span className="eyebrow-line" /> CUSTOMER EXIT RECORD</div>
          <p>{isNewProduct ? 'Enter the new product name, optional customer details, and upload an image.' : 'Choose a product and salesperson, then describe the visit in a few words.'}</p>
        </section>

        <form className="entry-form" onSubmit={handleSubmit}>
          <section className="product-section" aria-label="Product details">
            <div className="product-mode-row">
              <div>
                <span className="field-label">Product type</span>
                <span className="field-hint">Choose whether this is a new or existing product.</span>
              </div>
              <div className="product-mode-control">
                <span className={!isNewProduct ? 'mode-label active' : 'mode-label'}>Existing</span>
                <button
                  className={`mode-switch ${isNewProduct ? 'mode-switch-on' : ''}`}
                  type="button"
                                                                                                                                                                                   role="switch"
                  aria-label="New product"
                  aria-checked={isNewProduct}
                  disabled={phase !== 'idle' || isSaving}
                  onClick={() => {
                    const nextValue = !isNewProduct
                    setIsNewProduct(nextValue)
                    if (!nextValue) {
                      setImage(null)
                      const imageInput = document.getElementById('product-image')
                      if (imageInput) imageInput.value = ''
                    }
                    setSaveError('')
                    setSaveMessage('')
                  }}
                ><span /></button>
                <span className={isNewProduct ? 'mode-label active' : 'mode-label'}>New</span>
              </div>
            </div>

            <label className="field-label" htmlFor={isNewProduct ? 'product-name' : 'product-code'}>
              {isNewProduct ? 'Product name' : 'Product code'}
            </label>
            <input
              id={isNewProduct ? 'product-name' : 'product-code'}
              className="entry-input"
              type="text"
              autoComplete="off"
              placeholder={isNewProduct ? 'Enter product name' : 'Enter product code'}
              value={isNewProduct ? productName : productCode}
              onChange={(event) => isNewProduct ? setProductName(event.target.value) : setProductCode(event.target.value)}
              required
            />
          </section>

          {!isNewProduct && <section className={`transcript-card ${phase === 'recording' ? 'is-recording' : ''}`} aria-label="Description recording">
            <div className="card-header">
              <div className="card-title"><span className={`status-indicator status-${phase}`} /><div><h2>Description</h2><span className="status-label">{phase === 'recording' ? 'Listening now' : phase === 'connecting' ? 'Connecting to microphone' : phase === 'finalizing' ? 'Finishing the transcript' : 'Record a brief reason for the visit'}</span></div></div>
              <div className="recording-time"><span className="time-dot" />{formattedTime}</div>
            </div>

            <div className={`transcript-body ${transcript ? 'has-text' : ''}`} aria-live="polite" aria-atomic="false">
              {transcript ? <p className="transcript-text">{finalTranscript}{finalTranscript && interimTranscript ? ' ' : ''}<span className="interim-text">{interimTranscript}</span><span className="typing-caret" /></p> : <div className="empty-state"><span className="empty-icon"><Icon name="wave" size={22} /></span><p>Your spoken description will appear here</p><span>Press record and speak naturally.</span></div>}
            </div>

            <div className="card-footer"><span>{words} {words === 1 ? 'word' : 'words'}</span><span className="footer-separator" /><span>{transcript.length} characters</span><div className="footer-actions"><button className="text-action" type="button" onClick={copyTranscript} disabled={!transcript}><Icon name="copy" size={15} /> <span>Copy</span></button><button className="text-action" type="button" onClick={clearTranscript} disabled={!transcript}><Icon name="trash" size={15} /> <span>Clear</span></button></div></div>
          </section>}

          {!isNewProduct && <div className="entry-controls">
            {phase === 'recording'
              ? <button className="record-button stop-button" type="button" onClick={() => stopCapture()}><span className="button-icon"><Icon name="stop" size={15} /></span><span>Stop recording</span></button>
              : <button className="record-button" type="button" onClick={startCapture} disabled={phase === 'connecting' || phase === 'finalizing'}><span className="button-icon"><Icon name="mic" size={18} /></span><span>{phase === 'connecting' ? 'Connecting…' : phase === 'finalizing' ? 'Finalizing transcript…' : 'Record description'}</span></button>}
            <span className="secure-note"><span className="secure-check"><Icon name="check" size={11} /></span> Microphone access required</span>
          </div>}

          <section className="entry-lower-fields">
            {!isNewProduct && <div className="form-field">
              <label className="field-label" htmlFor="sales-person">Salesperson</label>
              <select
                id="sales-person"
                className="entry-input entry-select"
                value={salesPersonName}
                onChange={(event) => setSalesPersonName(event.target.value)}
                required
              >
                <option value="">Choose a salesperson</option>
                {staffList.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
              {staffList.length === 0 && <span className="field-hint">No staff are configured for this floor. Ask an admin to update the floor account.</span>}
            </div>}

            {isNewProduct && (
              <>
                <div className="form-field">
                  <label className="field-label" htmlFor="customer-name">Customer name</label>
                  <input
                    id="customer-name"
                    className="entry-input"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter customer name"
                    value={custName}
                    onChange={(event) => setCustName(event.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="field-label" htmlFor="customer-contact">Customer contact</label>
                  <input
                    id="customer-contact"
                    className="entry-input"
                    type="tel"
                    autoComplete="tel"
                    placeholder="Enter customer contact"
                    value={custContact}
                    onChange={(event) => setCustContact(event.target.value)}
                  />
                </div>
                <div className="form-field image-field">
                  <label className="field-label" htmlFor="product-image">Product image</label>
                  <input
                    id="product-image"
                    className="entry-file-input"
                    type="file"
                    accept={imageTypes}
                    onChange={(event) => setImage(event.target.files?.[0] ?? null)}
                  />
                  <span className="field-hint">Optional · JPEG, PNG, WebP, or GIF · up to 10 MB</span>
                </div>
              </>
            )}
          </section>

          <div className="save-feedback" role="status" aria-live="polite">
            {saveError && <span className="save-error">{saveError}</span>}
            {saveMessage && <span className="save-success">{saveMessage}</span>}
            {!saveError && !saveMessage && notice && <span>{notice}</span>}
          </div>
          <button className="save-entry-button" type="submit" disabled={isSaving || phase !== 'idle' || (!isNewProduct && staffList.length === 0)}>
            {isSaving ? 'Saving entry…' : 'Save floor entry'}
            {!isSaving && <span aria-hidden="true">→</span>}
          </button>
        </form>
      </main>
    </div>
  )
}
