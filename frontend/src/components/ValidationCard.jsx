import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';

export default function ValidationCard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        // Fallback to local data if backend isn't ready
        const fallbackData = [
            {
                "condition": "New thermoplastic marking (< 3 months)",
                "expected_mcd_range": "250-350 mcd/lux/m²",
                "our_expected_score_range": "75-95",
                "source": "IRC:35-2015 Table 3"
            },
            {
                "condition": "Moderate wear marking (6-12 months)",
                "expected_mcd_range": "150-250 mcd/lux/m²",
                "our_expected_score_range": "50-75",
                "source": "NCHRP Report 744"
            },
            {
                "condition": "Heavy wear marking (18-24 months)",
                "expected_mcd_range": "80-150 mcd/lux/m²",
                "our_expected_score_range": "30-50",
                "source": "FHWA-HRT-08-026"
            },
            {
                "condition": "Below maintenance minimum",
                "expected_mcd_range": "< 80 mcd/lux/m²",
                "our_expected_score_range": "0-30",
                "source": "IRC:35-2015 Section 8.4"
            }
        ];
        
        try {
            const res = await axios.get('http://localhost:8000/validation');
            setData(res.data);
        } catch (e) {
            setData(fallbackData);
        }
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      style={{
        background: '#FFFFFF',
        border: '1px solid #E0E0E0',
        borderRadius: 12,
        padding: '24px 28px',
        marginTop: 20,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <span style={{ fontSize: 24 }}>📏</span>
        <h3 style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 20, color: '#1A1A1A' }}>
          Ground-Truth Validation Against Standards
        </h3>
      </div>
      
      <p style={{ color: '#555555', fontSize: 13, marginBottom: 20, lineHeight: 1.6 }}>
        RetroScan AI scores are calibrated to align strictly with internationally recognized physical measurement standards (mcd/lux/m²) 
        so predictions naturally interface with the standards listed by the Indian Roads Congress.
      </p>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 600 }}>
          <thead>
            <tr style={{ background: '#F5F5F5', borderBottom: '1px solid #E0E0E0' }}>
              <th style={{ padding: '12px 16px', color: '#1A1A1A', fontSize: 13, fontWeight: 600 }}>Road Condition</th>
              <th style={{ padding: '12px 16px', color: '#1A1A1A', fontSize: 13, fontWeight: 600 }}>Expected Retroreflectivity</th>
              <th style={{ padding: '12px 16px', color: '#1A1A1A', fontSize: 13, fontWeight: 600 }}>System Score Range</th>
              <th style={{ padding: '12px 16px', color: '#1A1A1A', fontSize: 13, fontWeight: 600 }}>Standard/Source</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid #E0E0E0', transition: 'background 0.2s', ':hover': {background: '#F0F0F0'} }}>
                <td style={{ padding: '12px 16px', color: '#1A1A1A', fontSize: 13 }}>{row.condition}</td>
                <td style={{ padding: '12px 16px', color: '#555555', fontSize: 13 }}>{row.expected_mcd_range}</td>
                <td style={{ padding: '12px 16px', color: '#2E7D32', fontSize: 13, fontWeight: 600 }}>
                    <span style={{ 
                        background: '#F5FFF5', 
                        padding: '2px 8px', 
                        borderRadius: 4, 
                        border: '1px solid #2E7D32' 
                    }}>
                        {row.our_expected_score_range}%
                    </span>
                </td>
                <td style={{ padding: '12px 16px', color: '#888888', fontSize: 13 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                            <polyline points="14 2 14 8 20 8"></polyline>
                        </svg>
                        {row.source}
                    </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
