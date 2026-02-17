import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import OrigamiStar from './OrigamiStar';
import landingLogo from '../../68dbb3ce6044c53adb7bdf74_flow-logo-light.svg';
import { analyzeVoiceToStar } from '../utils/voiceAnalyzer';
import { saveStar, sendStarEmail } from '../lib/starService';
import { buildAppUrl } from '../lib/appUrl';
import { encodeSharePayload } from '../lib/sharePayload';
import { colors, fonts } from '../styles/theme';

/**
 * SENDER FLOW
 * landing -> name -> record -> preview -> send -> sealed
 */

const PALETTE_LABELS = {
  warm: 'Warm Tone',
  cool: 'Cool Tone',
  pink: 'Soft Tone',
  emotional: 'Heartfelt',
};

const EDGE_LABELS = {
  sharp: 'Bold Delivery',
  soft: 'Gentle Delivery',
};

const SENTIMENT_LABELS = {
  warm: 'Warm',
  calm: 'Calm',
  excited: 'Excited',
  thoughtful: 'Thoughtful',
};

  const FLOW_DRAFT_KEY = 'flowstars_sender_state_v2';
  const LEGACY_WISPR_HINT = 'After installing or opening Wispr Flow, return and keep typing here.';
  const UPDATED_WISPR_HINT = 'After installing or opening Wispr Flow, return and press fn key.';
  const FORMATTED_WISPR_HINT = 'After installing or opening\nWispr Flow, return and press fn key.';

const SenderFlow = () => {
  const [step, setStep] = useState('landing');
  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [messageDraft, setMessageDraft] = useState('');
  const [rawTranscript, setRawTranscript] = useState('');
  const [wisprHint, setWisprHint] = useState('');
  const [transcript, setTranscript] = useState('');
  const [starData, setStarData] = useState(null);
  const [shareLink, setShareLink] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [starUnfolded, setStarUnfolded] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  const buildRandomizedStar = async (nextTranscript, previousPalette = '') => {
    const mockAudioData = {};
    let attributes = await analyzeVoiceToStar(mockAudioData, nextTranscript);

    // Prevent "stuck" feeling by retrying if we hit the same palette repeatedly.
    let tries = 0;
    while (previousPalette && attributes?.colorPalette === previousPalette && tries < 3) {
      attributes = await analyzeVoiceToStar(mockAudioData, nextTranscript);
      tries += 1;
    }

    // Hard fallback: force a different palette if retries still match.
    if (previousPalette && attributes?.colorPalette === previousPalette) {
      const palettes = ['warm', 'cool', 'pink', 'emotional'].filter((p) => p !== previousPalette);
      const forcedPalette = palettes[Math.floor(Math.random() * palettes.length)] || 'warm';
      attributes = { ...attributes, colorPalette: forcedPalette };
    }

    return attributes;
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(FLOW_DRAFT_KEY);
      if (!raw) {
        setIsHydrated(true);
        return;
      }

      const saved = JSON.parse(raw);
      if (saved?.step && saved.step !== 'landing') {
        setStep(saved.step);
      }
      if (typeof saved?.recipientName === 'string') setRecipientName(saved.recipientName);
      if (typeof saved?.senderName === 'string') setSenderName(saved.senderName);
      if (typeof saved?.recipientEmail === 'string') setRecipientEmail(saved.recipientEmail);
      if (typeof saved?.messageDraft === 'string') setMessageDraft(saved.messageDraft);
      if (typeof saved?.rawTranscript === 'string') setRawTranscript(saved.rawTranscript);
      if (typeof saved?.wisprHint === 'string') {
        if (saved.wisprHint === LEGACY_WISPR_HINT || saved.wisprHint === UPDATED_WISPR_HINT) {
          setWisprHint(FORMATTED_WISPR_HINT);
        } else {
          setWisprHint(saved.wisprHint);
        }
      }
      if (typeof saved?.transcript === 'string') setTranscript(saved.transcript);
      if (saved?.starData) setStarData(saved.starData);
      if (typeof saved?.shareLink === 'string') setShareLink(saved.shareLink);
      if (typeof saved?.deliveryNote === 'string') setDeliveryNote(saved.deliveryNote);
      if (typeof saved?.starUnfolded === 'boolean') setStarUnfolded(saved.starUnfolded);
    } catch (error) {
      console.warn('Could not restore sender flow state:', error);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    const snapshot = {
      step,
      recipientName,
      senderName,
      recipientEmail,
      messageDraft,
      rawTranscript,
      wisprHint,
      transcript,
      starData,
      shareLink,
      deliveryNote,
      starUnfolded,
    };
    localStorage.setItem(FLOW_DRAFT_KEY, JSON.stringify(snapshot));
  }, [
    isHydrated,
    step,
    recipientName,
    senderName,
    recipientEmail,
    messageDraft,
    rawTranscript,
    wisprHint,
    transcript,
    starData,
    shareLink,
    deliveryNote,
    starUnfolded,
  ]);

  // Auto-unfold star after generation
  useEffect(() => {
    if (step === 'preview' && starData && !starUnfolded) {
      const timer = setTimeout(() => setStarUnfolded(true), 2000);
      return () => clearTimeout(timer);
    }
  }, [step, starData, starUnfolded]);

  const handleGenerate = async () => {
    const nextTranscript = messageDraft.trim();
    if (!nextTranscript) return;

    setIsGenerating(true);
    setRawTranscript(nextTranscript);
    setTranscript(nextTranscript);

    const attributes = await buildRandomizedStar(nextTranscript, starData?.colorPalette || '');
    setStarData(attributes);
    setStarUnfolded(false);

    setIsGenerating(false);
    setStep('preview');
  };

  const handleRegenerateStar = async () => {
    const nextTranscript = (rawTranscript || transcript || messageDraft).trim();
    if (!nextTranscript) return;

    setIsGenerating(true);
    const attributes = await buildRandomizedStar(nextTranscript, starData?.colorPalette || '');
    setStarData(attributes);
    setStarUnfolded(false);
    setIsGenerating(false);
    setStep('preview');
  };

  const handleConnectWisprFlow = () => {
    setWisprHint('Opening Wispr Flow...');
    window.open('https://wisprflow.ai/get-started?shortlink=lw5h199m&c=Website%20CTA&pid=website&af_xp=custom&source_caller=ui', '_blank', 'noopener,noreferrer');
    setTimeout(() => {
      setWisprHint(FORMATTED_WISPR_HINT);
    }, 1200);
  };

  const handleSend = async () => {
    const toName = recipientName.trim();
    const fromName = senderName.trim();
    const toEmail = recipientEmail.trim();

    if (!toName || !toEmail.includes('@')) {
      setDeliveryNote('Please fill To and a valid email.');
      return;
    }

    const safeFromName = fromName || 'Anonymous';

    setIsSending(true);
    try {
      const baseSlug = toName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '') || 'star';
      const slug = `${baseSlug}-${Date.now().toString(36)}`;

      const saved = await saveStar({
        slug,
        recipient_name: toName,
        recipient_email: toEmail,
        sender_name: safeFromName,
        transcript,
        audio_url: '',
        star_data: starData,
      });

      const sharePayload = encodeSharePayload({
        slug: saved?.slug || slug,
        recipient_name: toName,
        sender_name: safeFromName,
        transcript,
        star_data: starData,
      });

      if (saved) {
        const nextShareLink = buildAppUrl(`/to/${saved.slug}${sharePayload ? `?p=${sharePayload}` : ''}`);
        setShareLink(nextShareLink);
        const emailResult = await sendStarEmail({
          slug: saved.slug,
          recipientEmail: toEmail,
          recipientName: toName,
          senderName: safeFromName,
          transcript,
          shareLink: nextShareLink,
        });
        if (emailResult?.skipped) {
          setDeliveryNote('EmailJS is not configured yet. Share the link manually.');
        } else if (emailResult?.error) {
          setDeliveryNote('Email failed to send. Share the link manually.');
        } else {
          setDeliveryNote('Email sent successfully.');
        }
      } else {
        setShareLink(buildAppUrl(`/to/${slug}${sharePayload ? `?p=${sharePayload}` : ''}`));
        setDeliveryNote('Could not save star record. Share link manually.');
      }

      setStep('sealed');
    } catch (error) {
      console.error('Send flow error:', error);
      setDeliveryNote('Something went wrong while sending. Share the link manually.');
      setStep('sealed');
    } finally {
      setIsSending(false);
    }
  };

  const resetFlow = () => {
    setStep('landing');
    setRecipientName('');
    setSenderName('');
    setRecipientEmail('');
    setMessageDraft('');
    setRawTranscript('');
    setWisprHint('');
    setTranscript('');
    setStarData(null);
    setShareLink('');
    setDeliveryNote('');
    setStarUnfolded(false);
    setShowAbout(false);
    localStorage.removeItem(FLOW_DRAFT_KEY);
  };

  const handleBack = () => {
    if (step === 'sealed') {
      setStep('send');
      return;
    }
    if (step === 'send') {
      setStep('preview');
      return;
    }
    if (step === 'preview') {
      setStep('record');
      return;
    }
    if (step === 'record') {
      setStep('name');
      return;
    }
    if (step === 'name') {
      setStep('landing');
      return;
    }
    setStep('landing');
  };

  // Stat pills from starData
  const statPills = starData ? [
    { label: PALETTE_LABELS[starData.colorPalette] || 'Warm Tone', color: colors.coral },
    { label: EDGE_LABELS[starData.edgeType] || 'Gentle Delivery', color: colors.purple },
    { label: starData.rarityEffect === 'shimmer' ? 'Shimmer' : 'Steady Glow', color: colors.orange },
    { label: SENTIMENT_LABELS[starData.sentimentLabel] || 'Warm', color: colors.teal },
  ] : [];

  return (
    <div className={`sender-container ${step === 'landing' ? 'landing-mode' : ''}`}>
      {step !== 'landing' && (
        <button className="flow-back-btn" onClick={handleBack} aria-label="Go back">
          ←
        </button>
      )}
      <AnimatePresence mode="wait">
        {/* LANDING */}
        {step === 'landing' && (
          <motion.div
            key="landing"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="step-container landing-hero"
          >
            <img src={landingLogo} alt="Logo" className="landing-top-right-logo" />
            <button className="landing-about-btn" onClick={() => setShowAbout((prev) => !prev)}>
              About
            </button>

            {showAbout && (
              <div className="about-overlay" role="dialog" aria-label="About Flow Star" onClick={() => setShowAbout(false)}>
                <div className="about-modal" onClick={(e) => e.stopPropagation()}>
                  <button className="about-close-x" onClick={() => setShowAbout(false)} aria-label="Close About">
                    ×
                  </button>
                  <h3 className="about-title">About Flow Star</h3>

                  <h4 className="about-section-title">What Flow Star Is</h4>
                  <p>
                    Flow Star is a project made for the <strong>Wispr Flow x Contra Challenge</strong> with a
                    Valentine&apos;s Day theme focused on appreciation.
                  </p>
                  <p>
                    It is for the people who flow with you and matter to you, not only a partner:
                    family, co-founders, colleagues, mentors, and teammates.
                  </p>

                  <h4 className="about-section-title">What Hoshi Means</h4>
                  <p>
                    Hoshi means star in Japanese. In Japanese culture, people fold tiny origami
                    stars and share them with short notes for birthdays, milestones, and everyday
                    appreciation.
                  </p>

                  <div className="about-actions">
                    <button className="about-continue" onClick={() => setShowAbout(false)}>
                      Continue
                    </button>
                  </div>
                </div>
              </div>
            )}
            <div className="landing-grid">
              <div className="landing-copy">
                <h1 className="landing-title">
                  <span className="landing-title-main">Create a star for</span><br />
                  <span className="landing-title-main">someone you flow with</span>
                </h1>
                <p className="landing-subtitle">Show appreciation to people you create with, friends, family, and fellow creators.</p>
                <div className="landing-actions">
                  <button className="landing-primary-btn" onClick={() => setStep('name')}>
                    Continue
                  </button>
                  <button className="landing-secondary-btn" onClick={handleConnectWisprFlow}>
                    Connect to Flow
                  </button>
                </div>
              </div>

              <div className="landing-jar-wrap" aria-hidden="true">
                <div className="mock-jar jar-cork landing-jar">
                  <div className="jar-cork-lid" />
                  <div className="jar-lip" />
                  <div className="jar-neck" />
                  <div className="jar-glass">
                    <div className="jar-highlight" />
                    <div className="landing-stars-bed">
                      {Array.from({ length: 38 }).map((_, i) => (
                        <span key={i} className={`jar-star star-${i % 8}`} />
                      ))}
                    </div>
                  </div>
                  <div className="jar-base-shine" />
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* NAME */}
        {step === 'name' && (
          <motion.div
            key="name"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="step-container step-name"
          >
            <h2>Who is this star for?</h2>
            <p className="hint">Add the To and From names.</p>
            <div className="name-form">
              <label className="name-label" htmlFor="to-input">To</label>
              <input
                id="to-input"
                type="text"
                placeholder="Sarah, my co-founder"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && recipientName.trim()) setStep('record');
                }}
                className="name-field"
                autoFocus
              />

              <label className="name-label" htmlFor="from-input">From</label>
              <input
                id="from-input"
                type="text"
                placeholder="Anonymous (optional)"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && recipientName.trim()) setStep('record');
                }}
                className="name-field"
              />

              <button
                className="continue-text-link"
                onClick={() => setStep('record')}
                disabled={!recipientName.trim()}
              >
                Continue →
              </button>
            </div>
          </motion.div>
        )}

        {/* RECORD */}
        {step === 'record' && (
          <motion.div
            key="record"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="step-container step-record"
          >
            <h2>Share your appreciation with Wispr Flow</h2>
            <p className="hint">We recommend Wispr Flow for a more natural message, or you can type.</p>

            <div className="compose-shell">
              <input
                type="text"
                placeholder={`Write your message for ${recipientName}...`}
                value={messageDraft}
                onChange={(e) => setMessageDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && messageDraft.trim() && !isGenerating) {
                    e.preventDefault();
                    handleGenerate();
                  }
                }}
                className="message-input"
              />
              <button
                className="generate-inline-btn"
                onClick={handleGenerate}
                disabled={!messageDraft.trim() || isGenerating}
                aria-label="Generate Star"
                title="Generate Star"
              >
                {isGenerating ? '...' : '→'}
              </button>
            </div>
            <div className="record-link-row">
              <button className="connect-flow-link" onClick={handleConnectWisprFlow}>
                Connect to Flow
              </button>
            </div>

            {wisprHint && <p className="wispr-hint">{wisprHint}</p>}
          </motion.div>
        )}

        {/* PREVIEW */}
        {step === 'preview' && starData && (
          <motion.div
            key="preview"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="step-container preview-step"
          >
            <h2 className="preview-title">Your star for {recipientName}</h2>

            <div className="star-preview">
              <OrigamiStar starData={starData} floatingMode={true} isUnfolded={starUnfolded} />
            </div>

            {/* Stat pills */}
            <div className="stat-pills">
              {statPills.map((pill, i) => (
                <motion.div
                  key={i}
                  className="stat-pill"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                >
                  <span className="pill-dot" style={{ background: pill.color }} />
                  <span className="pill-label">{pill.label}</span>
                </motion.div>
              ))}
            </div>

            {/* Transcript */}
            <motion.div
              className="transcript-preview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              <div className="transcript-top">
                <p className="transcript-label">WHAT YOU SAID</p>
                <div className="feature-tag feature-tag-inline" aria-label="Voice memo status">
                  <span className="feature-tag-label">Voice Memo</span>
                  <span className="feature-tag-pill">Coming Soon</span>
                </div>
              </div>
              <p className="transcript-text">"{transcript}"</p>
              <p className="transcript-signoff">- Written with Wispr Flow</p>
            </motion.div>

            <motion.div
              className="preview-footer-actions"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.05, duration: 0.25 }}
            >
              <button className="preview-regenerate-link" onClick={handleRegenerateStar} disabled={isGenerating}>
                {isGenerating ? 'Regenerating...' : 'Generate New Star'}
              </button>
              <button className="preview-next-link" onClick={() => setStep('send')}>
                Continue →
              </button>
            </motion.div>
          </motion.div>
        )}

        {/* SEND — email input */}
        {step === 'send' && (
          <motion.div
            key="send"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="step-container step-send"
          >
            <h2>Send to {recipientName}</h2>
            <p className="hint">Enter their email to deliver the star</p>

            <input
              type="email"
              placeholder="sarah@example.com"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && recipientEmail.includes('@') && !isSending) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              className="text-input"
              autoFocus
            />

            <div className="voice-proof-panel">
              <p className="voice-proof-title">What you said</p>
              <p className="voice-proof-body">"{rawTranscript || transcript}"</p>
              <p className="voice-proof-signoff">- Written with Wispr Flow</p>
            </div>

            <div className="send-action-row">
              <button
                className="send-text-link"
                onClick={handleSend}
                disabled={!recipientEmail.includes('@') || isSending}
              >
                {isSending ? 'Sending...' : 'Send Star →'}
              </button>
            </div>
          </motion.div>
        )}

        {/* SEALED — confirmation */}
        {step === 'sealed' && (
          <motion.div
            key="sealed"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="step-container step-sealed"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="success-check"
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#17120F" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </motion.div>

            <h2 className="sealed-title">Star sent</h2>
            <p className="sent-to">
              {recipientEmail ? `Sent to ${recipientEmail}` : `Share this link with ${recipientName}`}
            </p>
            {deliveryNote && <p className="delivery-note">{deliveryNote}</p>}

            <div className="share-link-box">
              <span className="share-link-text">{shareLink}</span>
              <button
                className="copy-btn"
                onClick={() => navigator.clipboard.writeText(shareLink)}
              >
                Copy
              </button>
            </div>

            <button className="secondary-button sealed-reset-btn" onClick={resetFlow}>
              Create Another Star
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .sender-container {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: ${colors.bg};
          padding: 2rem;
          position: relative;
          overflow-x: hidden;
        }
        .sender-container.landing-mode {
          background: ${colors.bg};
          padding: 0;
        }
        .sender-container::before,
        .sender-container::after {
          content: '';
          position: absolute;
          width: 400px;
          height: 400px;
          border-radius: 50%;
          background: ${colors.teal};
          opacity: 0.08;
          filter: blur(120px);
          pointer-events: none;
        }
        .sender-container::before { bottom: -100px; left: -100px; }
        .sender-container::after  { bottom: -100px; right: -100px; }
        .sender-container.landing-mode::before,
        .sender-container.landing-mode::after {
          display: none;
        }
        .flow-back-btn {
          position: fixed;
          top: 28px;
          left: 28px;
          width: 44px;
          height: 44px;
          border-radius: 8px;
          border: 2.5px solid #17120F;
          background: #F5F1E9;
          color: #17120F;
          font-family: ${fonts.primary};
          font-size: 24px;
          line-height: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          z-index: 12;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28);
        }
        .flow-back-btn:hover {
          background: #ffffff;
        }

        .step-container {
          max-width: 480px;
          width: 100%;
          padding: 2.5rem 2rem;
          text-align: center;
          position: relative;
          z-index: 1;
        }
        .landing-hero {
          max-width: 100%;
          width: 100%;
          background: transparent;
          border-radius: 0;
          overflow: visible;
          padding: 0;
          border: none;
          position: relative;
        }
        .landing-top-right-logo {
          position: absolute;
          top: 44px;
          left: 34px;
          width: 132px;
          height: auto;
          object-fit: contain;
          z-index: 5;
          filter: drop-shadow(0 6px 18px rgba(0, 0, 0, 0.45));
          opacity: 0.98;
        }
        .landing-about-btn {
          position: absolute;
          top: 36px;
          right: 34px;
          height: auto;
          min-width: 0;
          padding: 0;
          border-radius: 0;
          border: none;
          background: transparent;
          color: ${colors.textBody};
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 16px;
          cursor: pointer;
          z-index: 8;
          line-height: 1.4;
          border-bottom: 1px solid transparent;
        }
        .landing-about-btn:hover {
          color: #ffffff;
          border-bottom-color: #ffffff;
        }
        .about-overlay {
          position: fixed;
          inset: 0;
          background: rgba(9, 10, 14, 0.66);
          backdrop-filter: blur(3px);
          display: grid;
          place-items: center;
          z-index: 20;
          padding: 1rem;
        }
        .about-modal {
          width: min(720px, 96vw);
          border-radius: 14px;
          border: 3px solid #17120F;
          background: #F5F1E9;
          color: #201A1A;
          text-align: left;
          padding: 24px;
          box-shadow: 0 24px 42px rgba(0, 0, 0, 0.42);
          position: relative;
        }
        .about-close-x {
          position: absolute;
          top: 12px;
          right: 12px;
          width: 34px;
          height: 34px;
          border-radius: 8px;
          border: 2.5px solid #17120F;
          background: #ffffff;
          color: #17120F;
          font-size: 24px;
          line-height: 1;
          cursor: pointer;
        }
        .about-title {
          margin: 0 0 0.9rem;
          font-family: ${fonts.accent};
          font-size: clamp(30px, 4.2vw, 42px);
          line-height: 1.05;
          color: #17120F;
        }
        .about-section-title {
          margin: 1rem 0 0.4rem;
          font-family: ${fonts.primary};
          font-size: 13px;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          color: #17120F;
        }
        .about-modal p {
          margin: 0 0 0.7rem;
          font-family: ${fonts.primary};
          font-size: 15px;
          line-height: 1.6;
          color: #201A1A;
        }
        .about-modal p strong {
          font-weight: 700;
        }
        .about-actions {
          display: flex;
          justify-content: flex-end;
          margin-top: 0.45rem;
        }
        .about-continue {
          height: 44px;
          padding: 0 1.1rem;
          border-radius: 8px;
          border: 2.5px solid #17120F;
          background: #E8C7FF;
          color: #201A1A;
          font-family: ${fonts.primary};
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
        }
        .landing-nav {
          margin: 1rem 1rem 0;
          min-height: 66px;
          border: 1px solid #D7D0C3;
          border-radius: 14px;
          background: #F5F1E9;
          display: flex;
          align-items: center;
          padding: 0.6rem 0.9rem;
          gap: 0.9rem;
        }
        .landing-brand {
          font-family: ${fonts.primary};
          font-weight: 700;
          color: #17120F;
          font-size: 18px;
          flex-shrink: 0;
        }
        .landing-nav-links {
          display: flex;
          gap: 1.1rem;
          color: #27211f;
          font-family: ${fonts.primary};
          font-size: 14px;
          flex: 1;
          flex-wrap: wrap;
        }
        .landing-nav-btn {
          height: 46px;
          border-radius: 14px;
          border: 2px solid #17120F;
          background: #E8C7FF;
          color: #201A1A;
          font-family: ${fonts.primary};
          font-weight: 600;
          font-size: 14px;
          padding: 0 1rem;
          cursor: pointer;
          flex-shrink: 0;
        }
        .landing-grid {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          padding: 0 1.2rem;
          position: relative;
        }
        .landing-copy {
          text-align: center;
          max-width: 760px;
          position: relative;
          z-index: 3;
          margin-top: -8vh;
        }
        .landing-kicker {
          font-family: ${fonts.primary};
          font-size: 11px;
          letter-spacing: 1.8px;
          color: #6f675f;
          margin-bottom: 0.8rem;
        }
        .landing-title {
          font-family: ${fonts.accent};
          line-height: 1.06;
          font-size: clamp(40px, 5.6vw, 62px);
          margin: 0;
        }
        .landing-title-main {
          color: ${colors.lavender};
          font-weight: 600;
        }
        .landing-subtitle {
          margin: 0.8rem auto 0;
          max-width: 600px;
          font-family: ${fonts.primary};
          font-size: 16px;
          color: ${colors.textBody};
          line-height: 1.4;
        }
        .landing-actions {
          display: flex;
          gap: 0.65rem;
          margin-top: 1.25rem;
          flex-wrap: wrap;
          justify-content: center;
        }
        .landing-primary-btn,
        .landing-secondary-btn {
          width: 198px;
          height: 48px;
          padding: 0 1rem;
          border-radius: 8px;
          border: 3.5px solid #17120F;
          font-family: ${fonts.primary};
          font-weight: 600;
          font-size: 15px;
          color: #201A1A;
          cursor: pointer;
          box-shadow: 0 1px 0 rgba(0, 0, 0, 0.22);
        }
        .landing-primary-btn {
          background: #E8C7FF;
        }
        .landing-secondary-btn {
          background: #F5F1E9;
        }
        .landing-jar-wrap {
          display: flex;
          justify-content: center;
          perspective: 800px;
          width: 100%;
          height: 390px;
          overflow: hidden;
          align-items: flex-start;
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          padding-top: 30px;
        }
        .landing-jar {
          width: 338px;
          margin: 0 auto;
          position: relative;
          transform-style: preserve-3d;
          transform: rotateX(8deg) rotateY(-8deg) translateY(2px) scale(2);
          transform-origin: top center;
        }
        .landing-jar .jar-cork-lid {
          width: 208px;
          height: 44px;
        }
        .landing-jar .jar-lip {
          width: 318px;
          height: 30px;
        }
        .landing-jar .jar-neck {
          width: 278px;
          height: 34px;
        }
        .landing-jar .jar-glass {
          width: 284px;
          height: 388px;
        }
        .landing-jar .jar-highlight {
          height: 280px;
        }
        .landing-jar .jar-base-shine {
          width: 178px;
        }
        .jar-cork-lid {
          width: 150px;
          height: 32px;
          background:
            radial-gradient(circle at 20% 35%, rgba(255, 235, 213, 0.35), transparent 55%),
            linear-gradient(145deg, #e8b58d 0%, #d89262 45%, #c97d4f 100%);
          border: 1px solid #b86f42;
          border-radius: 44% 44% 38% 38% / 65% 65% 35% 35%;
          margin: 0 auto;
          position: relative;
          z-index: 3;
          transform: translateZ(26px);
          box-shadow: 0 10px 22px rgba(0, 0, 0, 0.3);
        }
        .jar-lip {
          width: 210px;
          height: 22px;
          margin: -5px auto 0;
          background: linear-gradient(180deg, rgba(255,255,255,0.72), rgba(255,255,255,0.25));
          border: 1px solid rgba(255, 255, 255, 0.5);
          border-radius: 999px;
          position: relative;
          z-index: 2;
          backdrop-filter: blur(1.5px);
          transform: translateZ(18px);
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.16);
        }
        .jar-neck {
          width: 184px;
          height: 22px;
          margin: -3px auto 0;
          background: linear-gradient(180deg, rgba(255,255,255,0.35), rgba(255,255,255,0.14));
          border-left: 1px solid rgba(255,255,255,0.36);
          border-right: 1px solid rgba(255,255,255,0.36);
          border-bottom: 1px solid rgba(255,255,255,0.3);
          border-radius: 0 0 18px 18px;
          position: relative;
          z-index: 1;
          transform: translateZ(10px);
        }
        .jar-glass {
          width: 192px;
          height: 250px;
          margin: 0 auto;
          background:
            linear-gradient(100deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.2) 35%, rgba(255,255,255,0.28) 58%, rgba(255,255,255,0.08) 100%),
            radial-gradient(circle at 50% 20%, rgba(252, 206, 173, 0.15), transparent 50%),
            rgba(255,255,255,0.06);
          border: 1px solid rgba(255, 255, 255, 0.36);
          border-radius: 16px 16px 30px 30px;
          display: flex;
          align-items: center;
          justify-content: center;
          backdrop-filter: blur(8px);
          position: relative;
          overflow: hidden;
          box-shadow:
            inset 10px 0 12px rgba(255,255,255,0.16),
            inset -8px 0 10px rgba(255,255,255,0.1),
            0 20px 26px rgba(0, 0, 0, 0.23);
          transform: translateZ(2px);
        }
        .jar-highlight {
          position: absolute;
          left: 20px;
          top: 26px;
          width: 20px;
          height: 180px;
          background: linear-gradient(180deg, rgba(255,255,255,0.5), rgba(255,255,255,0.05));
          border-radius: 999px;
          filter: blur(0.25px);
        }
        .jar-base-shine {
          width: 120px;
          height: 22px;
          margin: -14px auto 0;
          background: radial-gradient(ellipse at center, rgba(255,255,255,0.48), rgba(255,255,255,0.05) 70%);
          border-radius: 50%;
          pointer-events: none;
          transform: translateZ(-8px);
        }
        .landing-stars-bed {
          position: absolute;
          left: 14px;
          right: 14px;
          top: 24px;
          bottom: auto;
          max-height: 220px;
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 7px;
          align-content: start;
          justify-items: center;
          padding: 8px 4px 8px;
          border-radius: 16px;
          background: radial-gradient(ellipse at center, rgba(255,255,255,0.18), transparent 72%);
          z-index: 2;
        }
        .jar-star {
          width: 26px;
          height: 26px;
          border-radius: 7px;
          transform: rotate(45deg);
          box-shadow: inset 0 0 0 1px rgba(0,0,0,0.08);
          animation: floaty 3.6s ease-in-out infinite;
        }
        .star-0 { background: #FBA23B; }
        .star-1 { background: #FFD95A; }
        .star-2 { background: #7AD8FF; }
        .star-3 { background: #DABEFF; }
        .star-4 { background: #FFA9E8; }
        .star-5 { background: #7CF3E3; }
        .star-6 { background: #D7F06C; }
        .star-7 { background: #67B9FF; }
        .jar-star:nth-child(2n) { animation-delay: 0.4s; }
        .jar-star:nth-child(3n) { animation-delay: 0.9s; }
        @keyframes floaty {
          0%, 100% { transform: rotate(45deg) translateY(0); }
          50% { transform: rotate(45deg) translateY(-4px); }
        }

        /* --- Typography --- */
        .title {
          font-family: ${fonts.accent};
          font-weight: 600;
          font-size: 42px;
          color: ${colors.lavender};
          margin-bottom: 1rem;
          line-height: 1.2;
        }
        @media (max-width: 640px) {
          .title { font-size: 28px; }
        }

        h2 {
          font-family: ${fonts.accent};
          font-weight: 600;
          font-size: 28px;
          color: ${colors.lavender};
          margin-bottom: 0.5rem;
          line-height: 1.3;
        }

        .subtitle {
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 14px;
          color: ${colors.textBody};
          margin: 0 auto 2.1rem;
          max-width: 420px;
          line-height: 1.5;
        }

        .hint {
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 14px;
          color: ${colors.textMuted};
          margin-bottom: 1.1rem;
        }

        /* --- Inputs --- */
        .text-input {
          width: 100%;
          padding: 0.9rem 1rem;
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 16px;
          background: #F5F1E9;
          border: 2.5px solid #17120F;
          border-radius: 8px;
          color: #201A1A;
          margin-bottom: 1.5rem;
          text-align: center;
          outline: none;
          transition: border-color 0.25s, box-shadow 0.25s;
        }
        .text-input:focus {
          border-color: #005744;
          box-shadow: 0 0 0 3px rgba(0, 87, 68, 0.2);
        }
        .text-input::placeholder {
          color: #6f675f;
        }

        .step-name h2 {
          font-size: clamp(30px, 3.4vw, 38px);
          margin-bottom: 0.45rem;
          text-align: center;
        }
        .step-record h2 {
          font-size: clamp(32px, 3.6vw, 40px);
          margin-bottom: 0.55rem;
          text-align: center;
          line-height: 1.08;
        }
        .step-name .hint {
          text-align: center;
          max-width: 460px;
          margin: 0 auto 1rem;
        }
        .step-record .hint {
          text-align: center;
          margin-bottom: 1.5rem;
          max-width: 560px;
          white-space: normal;
          text-wrap: balance;
          font-size: 14px;
        }
        .step-send h2 {
          text-align: left;
          font-size: clamp(30px, 3.4vw, 38px);
          margin-bottom: 0.5rem;
        }
        .step-send .hint {
          text-align: left;
          margin-bottom: 0.8rem;
        }
        .name-form {
          width: 100%;
          text-align: left;
        }
        .name-label {
          display: block;
          margin: 0.1rem 0 0.35rem;
          font-family: ${fonts.primary};
          font-size: 11px;
          letter-spacing: 1.2px;
          text-transform: uppercase;
          color: ${colors.textMuted};
        }
        .name-field {
          width: 100%;
          height: 52px;
          padding: 0 0.95rem;
          margin-bottom: 0.7rem;
          font-family: ${fonts.primary};
          font-size: 16px;
          font-weight: 400;
          color: #201A1A;
          border: 2.5px solid #17120F;
          border-radius: 8px;
          background: #F5F1E9;
          outline: none;
        }
        .name-field:focus {
          border-color: #005744;
          box-shadow: 0 0 0 3px rgba(0, 87, 68, 0.2);
        }
        .continue-text-link {
          margin-top: 0.1rem;
          margin-left: auto;
          display: inline-block;
          float: right;
          padding: 0;
          background: none;
          border: none;
          border-bottom: 2px solid #E8C7FF;
          border-radius: 0;
          font-family: ${fonts.primary};
          font-size: 16px;
          font-weight: 600;
          color: #E8C7FF;
          cursor: pointer;
          transition: color 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
        }
        .continue-text-link:hover {
          color: #ffffff;
          border-color: #ffffff;
          transform: translateX(1px);
        }
        .continue-text-link:disabled {
          opacity: 0.35;
          cursor: not-allowed;
          transform: none;
        }

        /* --- Buttons --- */
        .primary-button {
          padding: 0.85rem 2.2rem;
          font-family: ${fonts.primary};
          font-weight: 500;
          font-size: 14px;
          background: #E8C7FF;
          border: 2.5px solid #17120F;
          border-radius: 8px;
          color: #201A1A;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .primary-button:hover {
          background: #f3e7ff;
          transform: translateY(-1px);
        }
        .primary-button:active {
          background: #ffffff;
        }
        .primary-button:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
        .primary-button:disabled:hover {
          transform: none;
        }

        .send-button {
          padding: 0.85rem 2.2rem;
          font-family: ${fonts.primary};
          font-weight: 500;
          font-size: 14px;
          background: #E8C7FF;
          border: 2.5px solid #17120F;
          border-radius: 8px;
          color: #201A1A;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .send-button:hover {
          background: #f3e7ff;
          transform: translateY(-1px);
        }
        .send-button:active { background: #ffffff; }
        .send-button:disabled { opacity: 0.4; cursor: not-allowed; }
        .send-action-row {
          display: flex;
          justify-content: flex-end;
          margin: 0.1rem 0 0.35rem;
        }
        .send-text-link {
          padding: 0;
          background: none;
          border: none;
          border-bottom: 2px solid #E8C7FF;
          font-family: ${fonts.primary};
          font-size: 16px;
          font-weight: 600;
          color: #E8C7FF;
          cursor: pointer;
          white-space: nowrap;
        }
        .send-text-link:hover {
          color: #ffffff;
          border-bottom-color: #ffffff;
        }
        .send-text-link:disabled {
          opacity: 0.4;
          cursor: not-allowed;
          border-bottom-color: rgba(232, 199, 255, 0.5);
        }

        .secondary-button {
          padding: 0.7rem 1.5rem;
          background: #F5F1E9;
          border: 2.5px solid #17120F;
          border-radius: 8px;
          color: #201A1A;
          cursor: pointer;
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 13px;
          margin-top: 1.5rem;
          transition: all 0.2s ease;
        }
        .secondary-button:hover {
          background: #ffffff;
        }
        .preview-step {
          max-width: 760px;
        }
        .preview-title {
          margin: 0 0 0.1rem;
          font-size: clamp(32px, 4vw, 44px);
          line-height: 1.05;
          text-align: center;
        }
        .preview-regenerate-link {
          margin-top: 0;
          padding: 0;
          background: none;
          border: none;
          border-bottom: 1.5px solid ${colors.textMuted};
          font-family: ${fonts.primary};
          font-size: 13px;
          color: ${colors.textMuted};
          cursor: pointer;
          white-space: nowrap;
          opacity: 0.82;
        }
        .preview-regenerate-link:hover {
          color: #ffffff;
          border-bottom-color: #ffffff;
        }
        .preview-regenerate-link:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        /* --- Recording --- */
        .compose-shell {
          position: relative;
          margin: 0 0 0.55rem;
          border: 2.5px solid #17120F;
          border-radius: 8px;
          background: #F5F1E9;
          padding: 6px;
        }

        .message-input {
          width: 100%;
          padding: 0.8rem 52px 0.8rem 1rem;
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 14px;
          line-height: 1.3;
          background: transparent;
          border: none;
          border-radius: 6px;
          color: #201A1A;
          outline: none;
          transition: box-shadow 0.25s;
        }
        .compose-shell:focus-within {
          box-shadow: 0 0 0 3px ${colors.teal}25;
          border-color: ${colors.teal};
        }
        .message-input::placeholder {
          color: #6f675f;
        }
        .generate-inline-btn {
          position: absolute;
          top: 7px;
          right: 7px;
          width: 40px;
          height: 40px;
          border-radius: 8px;
          border: 2.5px solid #17120F;
          background: #E8C7FF;
          color: #201A1A;
          font-family: ${fonts.primary};
          font-size: 18px;
          font-weight: 700;
          cursor: pointer;
          line-height: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .generate-inline-btn:hover {
          background: #f3e7ff;
        }
        .generate-inline-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .connect-flow-link {
          margin: 0;
          display: inline-block;
          padding: 0;
          background: none;
          border: none;
          border-bottom: 2px solid #E8C7FF;
          color: #E8C7FF;
          font-family: ${fonts.primary};
          font-weight: 600;
          font-size: 15px;
          cursor: pointer;
          transition: color 0.2s ease, border-color 0.2s ease;
        }
        .connect-flow-link:hover {
          color: #ffffff;
          border-bottom-color: #ffffff;
        }
        .record-link-row {
          display: flex;
          justify-content: flex-end;
          margin: 0.15rem 0 1.1rem;
        }
        .record-generate-btn {
          display: block;
          margin: 46px auto 0;
          width: 220px;
          height: 48px;
          border-width: 3.5px;
          font-size: 15px;
          font-weight: 600;
        }

        .wispr-hint {
          font-family: ${fonts.primary};
          font-size: 11px;
          color: rgba(233, 212, 248, 0.45);
          margin-top: 44px;
          margin-bottom: 4px;
          width: 300px;
          max-width: 100%;
          margin-left: auto;
          margin-right: auto;
          white-space: pre-line;
          line-height: 1.35;
        }
        .wispr-hint + .record-generate-btn {
          margin-top: 8px;
        }

        .voice-proof-panel {
          text-align: left;
          border: none;
          border-radius: 10px;
          background: rgba(0, 0, 0, 0.2);
          padding: 0.75rem 0.85rem;
          margin: -0.15rem 0 0.55rem;
        }
        .voice-proof-title {
          font-family: ${fonts.primary};
          font-size: 11px;
          letter-spacing: 1.4px;
          text-transform: uppercase;
          color: ${colors.textMuted};
          margin-bottom: 0.35rem;
        }
        .voice-proof-body {
          font-family: ${fonts.primary};
          font-size: 13px;
          line-height: 1.5;
          color: ${colors.textBody};
          margin-bottom: 0.45rem;
        }
        .voice-proof-signoff {
          font-family: ${fonts.primary};
          font-size: 12px;
          line-height: 1.35;
          color: ${colors.textMuted};
        }

        @media (max-width: 640px) {
          .continue-text-link {
            float: none;
            width: auto;
          }
          .flow-back-btn {
            top: 18px;
            left: 14px;
            width: 40px;
            height: 40px;
            font-size: 22px;
          }
          .landing-grid {
            min-height: 100vh;
            padding: 0 1rem;
          }
          .landing-copy {
            margin-top: -2vh;
          }
          .landing-title {
            font-size: clamp(32px, 10vw, 44px);
          }
          .landing-top-right-logo {
            top: 26px;
            left: 16px;
            width: 108px;
            height: auto;
          }
          .landing-about-btn {
            top: 24px;
            right: 16px;
            font-size: 14px;
          }
          .about-modal {
            width: min(640px, 96vw);
            padding: 1rem 0.95rem 0.9rem;
          }
          .about-title {
            font-size: clamp(26px, 8vw, 34px);
          }
          .about-modal p {
            font-size: 14px;
          }
          .landing-subtitle {
            max-width: 330px;
            font-size: 14px;
          }
          .preview-regenerate-link {
            margin-top: -0.1rem;
          }
          .preview-title {
            font-size: clamp(29px, 9vw, 38px);
          }
          .preview-footer-actions {
            flex-direction: row;
            align-items: flex-start;
            justify-content: space-between;
            gap: 0.7rem;
          }
          .preview-right-actions {
            align-items: flex-start;
          }
          .transcript-top {
            flex-direction: column;
            align-items: flex-start;
            gap: 0.35rem;
            margin-bottom: 0.4rem;
          }
          .transcript-preview {
            width: min(100%, 320px);
          }
          .stat-pills {
            flex-wrap: wrap;
            overflow: visible;
          }
          .landing-primary-btn,
          .landing-secondary-btn {
            width: 100%;
            max-width: 290px;
            height: 46px;
          }
          .landing-jar-wrap {
            height: 250px;
            padding-top: 16px;
          }
          .landing-jar {
            width: 238px;
            transform: rotateX(8deg) rotateY(-8deg) translateY(0) scale(1.45);
          }
          .landing-jar .jar-cork-lid {
            width: 160px;
            height: 32px;
          }
          .landing-jar .jar-lip {
            width: 228px;
            height: 22px;
          }
          .landing-jar .jar-neck {
            width: 198px;
            height: 24px;
          }
          .landing-jar .jar-glass {
            width: 204px;
            height: 284px;
          }
          .landing-jar .jar-highlight {
            height: 194px;
          }
          .compose-shell {
            border-radius: 20px;
          }
          .message-input {
            padding-right: 1rem;
          }
          .generate-inline-btn {
            width: 38px;
            height: 38px;
            top: 6px;
            right: 6px;
            font-size: 17px;
          }
          .connect-flow-link {
            margin-top: 0.2rem;
            font-size: 14px;
          }
          .record-generate-btn {
            margin-top: 20px;
          }
        }

        /* --- Preview --- */
        .star-preview {
          margin: 0.15rem 0 0.2rem;
          display: flex;
          justify-content: center;
        }

        .stat-pills {
          display: flex;
          gap: 0.5rem;
          justify-content: center;
          flex-wrap: nowrap;
          width: min(100%, 560px);
          margin-top: 0.2rem;
          margin-bottom: 0.45rem;
          overflow-x: visible;
          scrollbar-width: none;
          -ms-overflow-style: none;
          padding-bottom: 2px;
          margin-left: auto;
          margin-right: auto;
        }
        .stat-pills::-webkit-scrollbar {
          display: none;
        }
        .stat-pill {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          background: rgba(15, 17, 24, 0.94);
          border: 1px solid rgba(0, 0, 0, 0.55);
          border-radius: 14px;
          font-family: ${fonts.primary};
          font-weight: 500;
          font-size: 12px;
          color: #ece4ff;
          flex: 0 0 auto;
        }
        .pill-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .pill-label {
          text-transform: capitalize;
        }

        .transcript-preview {
          padding: 1.05rem 1.15rem 1rem;
          margin-bottom: 0.65rem;
          width: min(100%, 560px);
          margin-left: auto;
          margin-right: auto;
          background: rgba(0, 0, 0, 0.28);
          border: none;
          border-radius: 10px;
          text-align: left;
        }
        .transcript-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
          margin-bottom: 0.45rem;
        }
        .transcript-label {
          margin: 0;
          font-family: ${fonts.primary};
          font-size: 11px;
          letter-spacing: 2.2px;
          text-transform: uppercase;
          color: ${colors.textMuted};
        }
        .transcript-text {
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 15px;
          line-height: 1.55;
          font-style: normal;
          color: #ffffff;
          margin: 0 0 0.55rem;
        }
        .transcript-signoff {
          margin: 0;
          font-family: ${fonts.primary};
          font-size: 12px;
          line-height: 1.35;
          color: ${colors.textMuted};
        }
        .feature-tag {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          margin: 0;
          padding: 0.34rem;
          border: 2.5px solid #17120F;
          border-radius: 8px;
          background: #F5F1E9;
          font-family: ${fonts.primary};
          color: #201A1A;
        }
        .feature-tag-inline {
          gap: 0.28rem;
          padding: 0.2rem;
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(0, 0, 0, 0.42);
          border-radius: 7px;
          box-shadow: none;
          filter: none;
        }
        .feature-tag-label {
          padding: 0.24rem 0.48rem;
          border-radius: 6px;
          border: 1.2px solid #17120F;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.4px;
          text-transform: uppercase;
          color: #201A1A;
        }
        .feature-tag-inline .feature-tag-label {
          padding: 0.16rem 0.36rem;
          border: 1px solid rgba(255, 255, 255, 0.16);
          color: rgba(245, 245, 245, 0.88);
          font-size: 10px;
        }
        .feature-tag-pill {
          padding: 0.24rem 0.54rem;
          border-radius: 6px;
          border: 1.5px solid #17120F;
          background: #FBA23B;
          font-size: 11px;
          font-weight: 600;
          color: #201A1A;
        }
        .feature-tag-inline .feature-tag-pill {
          padding: 0.16rem 0.38rem;
          font-size: 10px;
          background: #FBA23B;
          border-color: #17120F;
          color: #201A1A;
          box-shadow: none;
          filter: none;
        }
        .preview-footer-actions {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-top: 0.25rem;
          gap: 0.8rem;
          width: min(100%, 560px);
          margin-left: auto;
          margin-right: auto;
        }
        .preview-next-link {
          padding: 0;
          background: none;
          border: none;
          border-bottom: 2px solid #E8C7FF;
          font-family: ${fonts.primary};
          font-size: 16px;
          font-weight: 600;
          color: #E8C7FF;
          cursor: pointer;
          white-space: nowrap;
        }
        .preview-next-link:hover {
          color: #ffffff;
          border-bottom-color: #ffffff;
        }

        /* --- Sealed --- */
        .success-check {
          width: 58px;
          height: 58px;
          border-radius: 8px;
          border: 2.5px solid #17120F;
          background: #F5F1E9;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 1rem;
        }
        .step-sealed {
          max-width: 560px;
        }
        .sealed-title {
          font-size: clamp(30px, 3.4vw, 38px);
          margin-bottom: 0.35rem;
        }

        .sent-to {
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 14px;
          color: ${colors.textMuted};
          margin-bottom: 0.35rem;
        }

        .delivery-note {
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 12px;
          color: ${colors.textMuted};
          margin-bottom: 1.2rem;
        }

        .share-link-box {
          display: flex;
          align-items: center;
          gap: 0;
          border: 2.5px solid #17120F;
          border-radius: 8px;
          background: #F5F1E9;
          overflow: hidden;
          margin-bottom: 0.7rem;
        }
        .share-link-text {
          flex: 1;
          padding: 0.75rem 1rem;
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 13px;
          color: #201A1A;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .copy-btn {
          padding: 0.75rem 1.25rem;
          background: #E8C7FF;
          border: none;
          border-left: 2.5px solid #17120F;
          color: #201A1A;
          font-family: ${fonts.primary};
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
          transition: background 0.2s, color 0.2s;
        }
        .copy-btn:hover {
          background: #ffffff;
          color: #201A1A;
        }
        .sealed-reset-btn {
          border-width: 3.5px;
        }
      `}</style>
    </div>
  );
};

export default SenderFlow;
