import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ConditionsMatrix() {
  const [isOpen, setIsOpen] = useState(false);

  const CONDITIONS = [
    { condition: 'Day', status: 'Supported', how: 'Standard RGB analysis' },
    { condition: 'Night', status: 'Supported', how: 'Headlight retroreflection detection' },
    { condition: 'Dry', status: 'Supported', how: 'Standard analysis pipeline' },
    { condition: 'Wet/Rain', status: 'Supported', how: 'Weather-adjusted decay + wet surface compensation' },
    { condition: 'Foggy', status: 'Supported', how: 'Fog density factor in prediction model' },
    { condition: 'With Streetlight', status: 'Supported', how: 'Ambient light normalization' },
    { condition: 'Without Streetlight', status: 'Supported', how: 'Headlight-only retroreflection mode' },
    { condition: 'Vehicle-mounted', status: 'Supported', how: 'Primary capture method (dashcam)' },
    { condition: 'Drone-mounted', status: 'Compatible', how: 'Same pipeline accepts drone video input' }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.55 }}
      style={{
        background: '#FFFFFF', 
        border: '1px solid #E0E0E0',
        borderRadius: 12,
        marginTop: 20,
        overflow: 'hidden',
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      }}
    >
      {/* Header section which acts as the toggle */}
      <div 
        onClick={() => setIsOpen(!isOpen)}
        style={{
          padding: '24px 28px',
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          cursor: 'pointer',
          background: isOpen ? '#F5F5F5' : '#FFFFFF',
          transition: 'background 0.3s'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 24 }}>🌦️</span>
          <h3 style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 20, color: '#1A1A1A', margin: 0 }}>
            Conditions Coverage Matrix
          </h3>
        </div>
        <div style={{
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.3s',
            color: '#888888'
        }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div style={{ padding: '0 28px 24px', borderTop: '1px solid #E0E0E0' }}>
              <p style={{ color: '#555555', fontSize: 13, margin: '20px 0', lineHeight: 1.6 }}>
                The RetroScan AI pipeline handles edge cases automatically by normalizing imagery conditions seamlessly. Drone-mounted telemetry is also inherently supported given identical frame processing.
              </p>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 500 }}>
                  <thead>
                    <tr style={{ background: '#F5F5F5', borderBottom: '1px solid #E0E0E0' }}>
                      <th style={{ padding: '12px 16px', color: '#1A1A1A', fontSize: 13, fontWeight: 600 }}>Condition</th>
                      <th style={{ padding: '12px 16px', color: '#1A1A1A', fontSize: 13, fontWeight: 600 }}>Status</th>
                      <th style={{ padding: '12px 16px', color: '#1A1A1A', fontSize: 13, fontWeight: 600 }}>How it works</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CONDITIONS.map((row, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #E0E0E0', transition: 'background 0.2s', ':hover': {background: '#F0F0F0'} }}>
                        <td style={{ padding: '12px 16px', color: '#1A1A1A', fontSize: 13 }}>{row.condition}</td>
                        <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600 }}>
                            {row.status === 'Supported' ? (
                                <span style={{ color: '#2E7D32', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
                                    Supported
                                </span>
                            ) : (
                                <span style={{ color: '#E65100', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                                    Compatible
                                </span>
                            )}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#555555', fontSize: 13 }}>{row.how}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
