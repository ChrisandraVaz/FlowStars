import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import OrigamiStar from './OrigamiStar';
import { getStarBySlug } from '../lib/starService';
import { decodeSharePayload } from '../lib/sharePayload';
import { colors, fonts } from '../styles/theme';

/**
 * RECIPIENT FLOW - Receive and open star
 *
 * States:
 * 1. Sealed - Spline jar with gift tag
 * 2. Opening - Jar lid animation
 * 3. Floating - Star floats in celestial space
 * 4. Unfolded - Star reveals message + audio
 */

const RecipientFlow = ({ recipientSlug }) => {
  const [state, setState] = useState('loading'); // loading, sealed, opening, floating, unfolded
  const [stars, setStars] = useState([]);
  const [selectedStar, setSelectedStar] = useState(null);
  const [recipientData, setRecipientData] = useState(null);
  const [revealBeat, setRevealBeat] = useState(0);
  const timersRef = useRef([]);

  // Load star data on mount
  useEffect(() => {
    loadStarData(recipientSlug);
  }, [recipientSlug]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  const loadStarData = async (slug) => {
    const payloadParam = new URLSearchParams(window.location.search).get('p');
    const payload = decodeSharePayload(payloadParam);

    if (payload?.star_data) {
      const mappedPayload = {
        id: payload.slug || slug,
        sender: payload.sender_name || 'Someone special',
        starData: payload.star_data,
        transcript: payload.transcript || 'Someone special has something to say to you.',
      };
      setStars([mappedPayload]);
      setSelectedStar(mappedPayload);
      setRecipientData({ name: payload.recipient_name || slug.replace(/-/g, ' ') });
      setState('sealed');
      return;
    }

    const found = await getStarBySlug(slug);
    if (found) {
      const mapped = {
        id: found.id || slug,
        sender: found.sender_name || 'Someone special',
        starData: found.star_data,
        transcript: found.transcript,
      };
      setStars([mapped]);
      setSelectedStar(mapped);
      setRecipientData({ name: found.recipient_name || slug.replace(/-/g, ' ') });
      setState('sealed');
      return;
    }

    // Fallback mock if shared link is opened on a device without local data.
    setTimeout(() => {
      const mock = {
        id: 'fallback',
        sender: 'Someone special',
        starData: {
          colorPalette: 'pink',
          edgeType: 'soft',
          glowIntensity: 0.7,
          size: 1.0,
          rarityEffect: 'steady',
          sentimentLabel: 'warm',
        },
        transcript: 'Someone special has something to say to you.',
      };
      setStars([mock]);
      setSelectedStar(mock);
      setRecipientData({ name: slug.replace(/-/g, ' ') });
      setState('sealed');
    }, 400);
  };

  const handleOpen = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    setState('opening');
    setRevealBeat(0);

    timersRef.current.push(setTimeout(() => {
      setState('unfolded');
      setRevealBeat(1);
    }, 1000));

    timersRef.current.push(setTimeout(() => {
      setRevealBeat(2);
    }, 1850));

    timersRef.current.push(setTimeout(() => {
      setRevealBeat(3);
    }, 2700));
  };

  return (
    <div className="recipient-container">
      <AnimatePresence mode="wait">
        {/* LOADING */}
        {state === 'loading' && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="state-container"
          >
            <div className="loader">
              <div className="loader-dot" />
            </div>
            <p>Loading your stars...</p>
          </motion.div>
        )}

        {/* SEALED JAR */}
        {state === 'sealed' && (
          <motion.div
            key="sealed"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="state-container sealed"
          >
            <div className="gift-tag">
              <p className="tag-to">TO {recipientData?.name?.toUpperCase()}</p>
              <p className="tag-subtext">from those who give you flow</p>
            </div>

            {/* SPLINE JAR EMBED */}
            <div className="spline-jar">
              {/* TODO: Replace with actual Spline embed */}
              <div className="mock-jar jar-cork">
                <div className="jar-cork-lid" />
                <div className="jar-lip" />
                <div className="jar-neck" />
                <div className="jar-glass">
                  <div className="jar-highlight" />
                  <span className="jar-count">
                    {stars.length === 1 ? '1 star' : `${stars.length} stars`} waiting inside
                  </span>
                </div>
                <div className="jar-base-shine" />
                <div className="jar-string" />
              </div>
            </div>

            <button
              className="open-button"
              onClick={handleOpen}
            >
              Open Jar
            </button>
          </motion.div>
        )}

        {/* OPENING ANIMATION */}
        {state === 'opening' && (
          <motion.div
            key="opening"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="state-container opening"
          >
            <div className="spline-jar animating">
              <div className="mock-jar jar-cork opening-animation">
                <motion.div
                  className="jar-cork-lid"
                  animate={{ y: -100, opacity: 0 }}
                  transition={{ duration: 1.5 }}
                />
                <div className="jar-lip" />
                <div className="jar-neck" />
                <div className="jar-glass">
                  <div className="jar-highlight" />
                  <motion.div
                    className="stars-rising"
                    animate={{ y: -200, opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 2 }}
                  >
                    <svg width="20" height="20" viewBox="0 0 20 20">
                      <polygon points="10,0 12,7 20,7 14,12 16,20 10,15 4,20 6,12 0,7 8,7" fill={colors.orange}/>
                    </svg>
                  </motion.div>
                </div>
                <div className="jar-base-shine" />
              </div>
            </div>
          </motion.div>
        )}

        {/* UNFOLDED MESSAGE */}
        {state === 'unfolded' && selectedStar && (
          <motion.div
            key="unfolded"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="state-container unfolded"
          >
            <div className="unfolded-content">
              <p className="cinematic-kicker">A star was folded for you</p>
              <div className="star-display">
                <OrigamiStar
                  starData={selectedStar.starData}
                  isUnfolded={revealBeat >= 2}
                />
              </div>

              <motion.div
                className="message-panel"
                initial={false}
                animate={{ opacity: revealBeat >= 3 ? 1 : 0, y: revealBeat >= 3 ? 0 : 20 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
              >
                <div className="sender-info">
                  <span className="from-label">From</span>
                  <span className="sender-name">{selectedStar.sender}</span>
                </div>

                <motion.p
                  className="message-text"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1, duration: 1 }}
                >
                  <span className="message-alert-text">"{selectedStar.transcript}"</span>
                  <span className="message-alert-signoff">- Written with Wispr Flow</span>
                </motion.p>

                <div className="star-attributes">
                  <div className="attribute">
                    Sentiment: <strong>{selectedStar.starData.sentimentLabel}</strong>
                  </div>
                  <div className="attribute">
                    Created from voice
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .recipient-container {
          min-height: 100vh;
          background: ${colors.bg};
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2rem;
          position: relative;
          overflow: hidden;
        }

        /* Ambient glow from bottom */
        .recipient-container::before,
        .recipient-container::after {
          content: '';
          position: absolute;
          width: 500px;
          height: 500px;
          border-radius: 50%;
          background: ${colors.teal};
          opacity: 0.10;
          filter: blur(150px);
          pointer-events: none;
        }
        .recipient-container::before {
          bottom: -200px;
          left: -100px;
        }
        .recipient-container::after {
          bottom: -200px;
          right: -100px;
        }

        .state-container {
          max-width: 600px;
          width: 100%;
          text-align: center;
          color: ${colors.textBody};
          font-family: ${fonts.primary};
          position: relative;
          z-index: 1;
        }

        .loader {
          margin-bottom: 1rem;
        }
        .loader-dot {
          width: 12px;
          height: 12px;
          background: ${colors.lavender};
          border-radius: 50%;
          margin: 0 auto;
          animation: pulse 1.5s ease-in-out infinite;
        }

        /* --- Gift Tag --- */
        .gift-tag {
          padding: 0.4rem 0.6rem;
          margin-bottom: 1.2rem;
          position: relative;
        }

        .tag-to {
          font-family: ${fonts.accent};
          font-size: clamp(32px, 4.2vw, 46px);
          font-weight: 600;
          line-height: 1.06;
          letter-spacing: 0;
          color: ${colors.lavender};
          margin-bottom: 0.45rem;
          text-transform: none;
        }

        .tag-subtext {
          font-family: ${fonts.primary};
          font-size: 14px;
          font-weight: 400;
          color: ${colors.textBody};
          line-height: 1.45;
        }

        /* --- Jar --- */
        .spline-jar {
          margin: 3rem 0;
          perspective: 1000px;
        }

        .mock-jar {
          width: 220px;
          margin: 0 auto;
          position: relative;
          transform-style: preserve-3d;
          transform: rotateX(8deg) rotateY(-8deg);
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

        .jar-cork-lid::before {
          content: '';
          position: absolute;
          left: 12px;
          right: 12px;
          top: 6px;
          height: 8px;
          border-radius: 999px;
          background: rgba(255, 236, 216, 0.35);
        }

        .jar-cork-lid::after {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          bottom: -7px;
          height: 8px;
          background: linear-gradient(180deg, rgba(156, 92, 56, 0.85), rgba(120, 68, 40, 0.95));
          border-radius: 0 0 14px 14px;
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

        .jar-lip::after {
          content: '';
          position: absolute;
          left: 14px;
          right: 14px;
          top: 5px;
          height: 8px;
          border-radius: 999px;
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.55), rgba(255, 255, 255, 0.05));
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

        .jar-glass::before {
          content: '';
          position: absolute;
          inset: 8px 14px 20px 14px;
          border-radius: 14px 14px 24px 24px;
          border-left: 1px solid rgba(255,255,255,0.35);
          border-right: 1px solid rgba(255,255,255,0.22);
          pointer-events: none;
        }

        .jar-glass::after {
          content: '';
          position: absolute;
          left: 20px;
          right: 20px;
          bottom: 8px;
          height: 24px;
          border-radius: 50%;
          background: radial-gradient(ellipse at center, rgba(255,255,255,0.38), rgba(255,255,255,0.04) 70%);
          pointer-events: none;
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

        .jar-count {
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 14px;
          color: ${colors.textMuted};
        }

        .jar-string {
          width: 2px;
          height: 30px;
          background: ${colors.orange};
          margin: 0 auto;
        }

        /* --- Open Button --- */
        .open-button {
          width: 198px;
          height: 48px;
          padding: 0 1rem;
          background: #E8C7FF;
          border: 3.5px solid #17120F;
          border-radius: 8px;
          color: #201A1A;
          font-family: ${fonts.primary};
          font-weight: 600;
          font-size: 15px;
          cursor: pointer;
          box-shadow: 0 1px 0 rgba(0, 0, 0, 0.22);
        }

        .cinematic-kicker {
          font-family: ${fonts.accent};
          font-style: normal;
          font-weight: 600;
          font-size: clamp(30px, 4.2vw, 42px);
          color: ${colors.lavender};
          margin-bottom: 0.55rem;
          line-height: 1.08;
        }
        .open-button:hover {
          background: #f3e7ff;
        }

        .stars-rising {
          display: flex;
          gap: 0.5rem;
          justify-content: center;
        }

        /* --- Floating / Constellation --- */
        .celestial-space {
          padding: 2rem;
        }

        .floating-title {
          font-family: ${fonts.accent};
          font-weight: 600;
          font-size: 28px;
          color: ${colors.lavender};
          margin-bottom: 0.5rem;
        }

        .floating-subtitle {
          color: ${colors.textMuted};
          margin-bottom: 3rem;
          font-family: ${fonts.primary};
        }

        .stars-field {
          display: flex;
          gap: 3rem;
          justify-content: center;
          align-items: center;
          flex-wrap: wrap;
          min-height: 400px;
          position: relative;
        }

        .constellation-lines {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
        }

        .star-wrapper {
          position: relative;
        }

        .star-container {
          cursor: pointer;
          transition: transform 0.3s;
        }

        .sender-label {
          text-align: center;
          margin-top: 1rem;
          font-family: ${fonts.accent};
          font-style: italic;
          font-size: 14px;
          color: ${colors.textMuted};
        }

        /* --- Unfolded --- */
        .unfolded-content {
          display: flex;
          flex-direction: column;
          gap: 2rem;
          padding: 2rem;
        }

        .back-button {
          align-self: flex-start;
          padding: 0.5rem 0;
          background: none;
          border: none;
          color: ${colors.textMuted};
          cursor: pointer;
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 14px;
          margin-bottom: 1rem;
          transition: color 0.2s;
        }
        .back-button:hover {
          color: ${colors.lavender};
        }

        .star-display {
          display: flex;
          justify-content: center;
        }

        .message-panel {
          padding: 2rem;
          border-radius: 12px;
        }

        .sender-info {
          display: flex;
          align-items: baseline;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
        }

        .from-label {
          font-family: ${fonts.primary};
          font-weight: 500;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 3px;
          color: ${colors.textMuted};
        }

        .sender-name {
          font-family: ${fonts.accent};
          font-style: normal;
          font-size: 18px;
          font-weight: 600;
          color: ${colors.lavender};
        }

        .message-text {
          display: block;
          margin: 1.25rem 0 0.85rem;
          padding: 0.95rem 1rem 0.9rem;
          border-radius: 10px;
          background: rgba(177, 171, 160, 0.17);
          border: 1px solid rgba(177, 171, 160, 0.25);
        }

        .message-alert-text {
          display: block;
          font-family: ${fonts.primary};
          font-weight: 400;
          font-size: 18px;
          line-height: 1.6;
          color: ${colors.lavender};
          margin-bottom: 0.5rem;
        }

        .message-alert-signoff {
          display: block;
          font-family: ${fonts.primary};
          font-size: 12px;
          line-height: 1.35;
          color: ${colors.textMuted};
        }

        .play-voice-button {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem 1.5rem;
          background: ${colors.teal};
          border: none;
          border-radius: 30px;
          color: ${colors.bg};
          font-family: ${fonts.primary};
          font-weight: 500;
          font-size: 14px;
          cursor: pointer;
          transition: all 0.3s;
          margin: 1rem 0;
        }
        .play-voice-button:hover {
          filter: brightness(1.2);
          transform: scale(1.03);
        }

        .star-attributes {
          margin-top: 2rem;
          padding-top: 1.5rem;
          border-top: 1px solid ${colors.purple}30;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .attribute {
          font-family: ${fonts.primary};
          font-size: 13px;
          color: ${colors.textMuted};
        }

        .attribute strong {
          color: ${colors.coral};
        }

        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.8; }
        }
      `}</style>
    </div>
  );
};

export default RecipientFlow;
