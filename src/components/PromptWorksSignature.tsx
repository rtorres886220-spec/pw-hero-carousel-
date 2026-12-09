interface PromptWorksSignatureProps {
  className?: string;
  heightPx?: number;
}

/**
 * Hand-traced pointed-pen calligraphy signature matching the studio's
 * fine-nib "PromptWorks" mark: sweeping open-bowl P with descender,
 * connected "rompt" minuscules with sweeping t-crossbar bridging to a
 * soaring W ascender, and delicate trailing exit flourish on "orks".
 */
export default function PromptWorksSignature({
  className = '',
  heightPx,
}: PromptWorksSignatureProps) {
  return (
    <svg
      viewBox="0 0 218 74"
      fill="none"
      aria-hidden="true"
      className={`block shrink-0 overflow-visible ${className}`}
      style={
        heightPx !== undefined
          ? {
              height: `${heightPx}px`,
              width: `${Math.round(((heightPx * 218) / 74) * 100) / 100}px`,
            }
          : undefined
      }
    >
      {/* Capital P: slanted stem descending below baseline */}
      <path
        d="M31.5 17.5 C28.2 31.5 23.2 49.5 18.2 66.5"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {/* Capital P: wide sweeping left entry curve & open bowl */}
      <path
        d="M8.5 43.5 C4.2 42.2 4.8 35.8 9.2 30.2 C16.5 20.8 27.8 11.2 38.6 10.6 C46.8 10.2 50.4 16.4 47.4 24.4 C44.2 32.8 32.8 38.6 19.6 39.2"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* r */}
      <path
        d="M41.2 43.2 C43.2 38.8 45.2 35.2 46.8 33.4 C48.2 33.8 49.4 34.4 50.4 34.2 C49.2 37.6 48.2 40.6 47.8 42.8 C49.4 42.6 51.2 41.2 53.2 39.2"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* o */}
      <path
        d="M60.8 35.6 C58.8 33.4 55.2 34.6 53.4 38.2 C51.8 41.4 53.6 43.8 56.8 43.2 C59.8 42.6 62.2 38.8 61.2 35.8 C61.2 37.2 62.2 38.4 64.2 38.2"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* m */}
      <path
        d="M64.2 43.2 C65.4 39.2 66.8 35.4 67.6 33.8 C68.6 35.8 68.4 39.8 68.2 42.8 C69.8 38.4 71.8 34.8 73.2 33.8 C74.2 35.6 73.8 39.8 73.4 42.8 C75.2 38.4 77.2 34.8 78.6 33.8 C79.6 35.4 78.8 39.8 78.4 42.4 C79.6 43.4 81.4 41.8 83.4 39.6"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* p */}
      <path
        d="M86.2 31.8 C84.0 40.6 81.6 49.8 79.4 57.6"
        stroke="currentColor"
        strokeWidth="1.0"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M85.2 37.2 C87.2 34.4 90.4 33.6 92.2 35.2 C93.8 36.8 92.4 41.6 88.8 43.2 C86.8 44.0 85.4 43.4 85.2 42.2 C88.6 42.4 92.2 40.6 95.4 37.6"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* t + sweeping crossbar bridging toward W */}
      <path
        d="M101.6 17.8 C99.4 26.8 97.2 35.8 96.0 42.6 C95.6 44.4 97.6 44.2 100.4 41.2"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M91.4 24.8 C99.6 23.2 107.8 21.8 115.6 20.8"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* Capital W with narrow valleys & tall soaring right ascender */}
      <path
        d="M113.8 19.8 C111.8 28.4 109.8 37.2 109.4 43.6 C113.8 37.4 118.6 30.2 123.6 23.8 C122.4 31.2 121.6 38.4 121.8 43.6 C128.4 33.4 139.2 17.2 151.8 7.8 C153.4 6.6 154.6 7.4 154.0 9.4"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* o (Works) */}
      <path
        d="M148.4 35.4 C146.2 33.6 142.8 34.8 141.2 38.2 C139.8 41.4 141.6 43.8 144.8 43.0 C147.8 42.2 149.8 38.6 148.8 35.6 C149.0 37.2 150.2 38.2 152.2 38.0"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* r (Works) */}
      <path
        d="M152.2 43.2 C154.0 38.8 155.8 35.4 157.2 33.6 C158.4 34.0 159.4 34.6 160.4 34.4 C159.2 37.8 158.4 40.6 158.2 42.8 C159.6 42.6 161.6 41.0 163.8 38.8"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* k */}
      <path
        d="M163.8 38.8 C168.4 33.6 174.4 24.4 176.8 17.8 C177.4 16.2 176.2 15.8 175.0 17.8 C172.2 24.8 169.4 34.8 167.2 43.4"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M170.2 37.2 C173.4 35.2 176.8 33.6 177.8 34.8 C178.4 35.6 176.0 37.4 172.6 38.2 C174.8 40.0 176.8 42.0 178.6 42.8 C180.2 43.4 182.2 41.8 184.2 39.2"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* s + delicate horizontal-upward trailing exit flourish */}
      <path
        d="M188.6 34.8 C186.2 34.4 184.6 36.0 185.6 37.4 C186.8 39.0 190.2 40.2 189.6 42.4 C189.0 44.0 185.6 44.4 183.6 43.2 C182.4 42.4 182.8 41.0 184.4 40.6 C192.4 39.6 202.8 33.6 211.2 31.4 C213.4 30.8 214.4 31.6 213.6 33.0"
        stroke="currentColor"
        strokeWidth="0.88"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
