declare module 'react-qr-scanner' {
    import { Component } from 'react';
  
    export interface QrScannerProps {
      delay?: number;
      style?: object;
      onError?: (error: any) => void;
      onScan?: (data: { text: string } | null) => void;
      onLoad?: () => void;
      facingMode?: 'user' | 'environment';
      legacyMode?: boolean;
      resolution?: number;
      chooseDeviceId?: () => Promise<string>;
    }
  
    export default class QrScanner extends Component<QrScannerProps> {}
  }