import { Button } from "@/components/ui/button";
import { Info, QrCode, RefreshCw } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useState } from "react";
import { formatTimestamp } from "./formatTimestamp";

interface QRCodePageProps {
  currentUser: string;
  onLogAction: (number: string, action: string) => void;
}

function buildQRUrl(token: string): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(token)}&bgcolor=0a0f1e&color=00e5ff&margin=20`;
}

function generateToken(number: string): string {
  return `ccps-auth:${number}:${Date.now()}`;
}

export function QRCodePage({ currentUser, onLogAction }: QRCodePageProps) {
  const [token, setToken] = useState<string>(() => generateToken(currentUser));
  const [generatedAt, setGeneratedAt] = useState<number>(() => Date.now());
  const [imgKey, setImgKey] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);

  const handleRegenerate = useCallback(() => {
    const newToken = generateToken(currentUser);
    setToken(newToken);
    setGeneratedAt(Date.now());
    setImgKey((k) => k + 1);
    setImgLoaded(false);
    onLogAction(currentUser, "QR code regenerated");
  }, [currentUser, onLogAction]);

  const qrUrl = buildQRUrl(token);

  return (
    <section data-ocid="qrcode.section" className="space-y-6 max-w-sm mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h2 className="text-xl font-mono font-bold text-foreground">
          My QR Code
        </h2>
        <p className="text-xs font-mono text-muted-foreground mt-1">
          Use this code to login from the QR Login screen
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border-2 border-cyber-cyan/30 bg-card/60 p-6 text-center space-y-4"
      >
        {/* QR image */}
        <div className="relative w-[200px] h-[200px] mx-auto rounded-xl overflow-hidden border border-cyber-cyan/20">
          {!imgLoaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
              <QrCode size={32} className="text-cyber-cyan/40 animate-pulse" />
            </div>
          )}
          <img
            key={imgKey}
            src={qrUrl}
            alt="Your QR login code"
            width={200}
            height={200}
            onLoad={() => setImgLoaded(true)}
            className={`w-full h-full transition-opacity duration-300 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
          />

          {/* Corner overlays */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1.5 left-1.5 w-5 h-5 border-t-2 border-l-2 border-cyber-cyan/60" />
            <div className="absolute top-1.5 right-1.5 w-5 h-5 border-t-2 border-r-2 border-cyber-cyan/60" />
            <div className="absolute bottom-1.5 left-1.5 w-5 h-5 border-b-2 border-l-2 border-cyber-cyan/60" />
            <div className="absolute bottom-1.5 right-1.5 w-5 h-5 border-b-2 border-r-2 border-cyber-cyan/60" />
          </div>
        </div>

        {/* User number */}
        <div>
          <p className="text-sm font-mono font-bold text-cyber-cyan">
            {currentUser}
          </p>
          <p className="text-[10px] font-mono text-muted-foreground mt-0.5">
            Generated: {formatTimestamp(generatedAt)}
          </p>
        </div>

        {/* Token display */}
        <div className="rounded-lg bg-muted/30 px-3 py-2">
          <p className="text-[9px] font-mono text-muted-foreground/60 break-all leading-relaxed">
            {token}
          </p>
        </div>

        <Button
          data-ocid="qrcode.regenerate_button"
          onClick={handleRegenerate}
          variant="outline"
          className="w-full font-mono border-cyber-cyan/30 text-cyber-cyan hover:bg-cyber-cyan/10"
        >
          <RefreshCw size={14} className="mr-2" />
          Regenerate QR Code
        </Button>
      </motion.div>

      {/* Instructions */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25 }}
        className="rounded-xl border border-border/30 bg-card/30 p-4 space-y-2"
      >
        <div className="flex items-center gap-2 text-xs font-mono text-cyber-cyan/80">
          <Info size={12} />
          How to use
        </div>
        <ol className="text-xs font-mono text-muted-foreground space-y-1 list-decimal list-inside">
          <li>Open CCPS on the device you want to login from</li>
          <li>Select &quot;QR Login&quot; tab on the login screen</li>
          <li>Point the camera at this QR code</li>
          <li>Authentication completes automatically</li>
        </ol>
        <p className="text-[10px] font-mono text-muted-foreground/60">
          Each QR code is time-stamped. Regenerate to create a fresh token.
        </p>
      </motion.div>
    </section>
  );
}
