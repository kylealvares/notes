import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';

export const size = {
  width: 32,
  height: 32,
};

export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
        }}
      >
        <div
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '9999px',
            background:
              'linear-gradient(135deg, rgba(252, 211, 77, 0.95) 0%, rgba(245, 158, 11, 0.85) 55%, rgba(87, 83, 78, 0.9) 100%)',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            boxSizing: 'border-box',
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  );
}