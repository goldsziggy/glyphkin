import { describe, expect, it } from 'vitest';
import { classifyDeviceSignals, mobileSupport } from '../src/platform/mobileSupport';

describe('Mobile Device Detection & Mobile Play Experience', () => {
  it('detects iPhone and Android phones across portrait and landscape orientations', () => {
    const iphonePortrait = classifyDeviceSignals({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
      coarsePointer: true,
      maxTouchPoints: 5,
      viewportWidth: 390,
      viewportHeight: 844,
    });
    expect(iphonePortrait.deviceClass).toBe('phone');
    expect(iphonePortrait.isPhoneOrMobile).toBe(true);
    expect(iphonePortrait.orientation).toBe('portrait');

    const androidLandscape = classifyDeviceSignals({
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Mobile Safari/537.36',
      uaMobile: true,
      coarsePointer: true,
      maxTouchPoints: 5,
      viewportWidth: 844,
      viewportHeight: 390,
    });
    expect(androidLandscape.deviceClass).toBe('phone');
    expect(androidLandscape.isPhoneOrMobile).toBe(true);
    expect(androidLandscape.orientation).toBe('landscape');
  });

  it('detects touch tablets and leaves standard desktop monitors as desktop', () => {
    const ipad = classifyDeviceSignals({
      userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15',
      coarsePointer: true,
      maxTouchPoints: 5,
      viewportWidth: 768,
      viewportHeight: 1024,
    });
    expect(ipad.deviceClass).toBe('tablet');
    expect(ipad.isPhoneOrMobile).toBe(true);

    const desktop = classifyDeviceSignals({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0',
      coarsePointer: false,
      maxTouchPoints: 0,
      viewportWidth: 1440,
      viewportHeight: 900,
    });
    expect(desktop.deviceClass).toBe('desktop');
    expect(desktop.isPhoneOrMobile).toBe(false);
  });

  it('respects ?mobile=1 and ?mobile=0 query overrides', () => {
    const forcedMobile = classifyDeviceSignals({
      userAgent: 'Desktop Browser',
      coarsePointer: false,
      maxTouchPoints: 0,
      viewportWidth: 1280,
      viewportHeight: 800,
      queryOverride: '1',
    });
    expect(forcedMobile.isPhoneOrMobile).toBe(true);
    expect(forcedMobile.forcedByQuery).toBe(true);

    const forcedDesktop = classifyDeviceSignals({
      userAgent: 'iPhone Mobile',
      coarsePointer: true,
      maxTouchPoints: 5,
      viewportWidth: 390,
      viewportHeight: 844,
      queryOverride: '0',
    });
    expect(forcedDesktop.isPhoneOrMobile).toBe(false);
    expect(forcedDesktop.deviceClass).toBe('desktop');
    expect(forcedDesktop.forcedByQuery).toBe(true);
  });

  it('toggles Mobile Play Mode, Touch Pacing Assist, and physical keyboard auto-sensing cleanly', () => {
    mobileSupport.chooseDesktopControls();
    expect(mobileSupport.isMobileModeActive()).toBe(false);
    expect(mobileSupport.isTouchPacingAssistActive()).toBe(false);

    mobileSupport.enableMobilePlay({
      keyboardStyle: 'game',
      overworldControls: 'hybrid',
      touchPacingAssist: true,
    });
    expect(mobileSupport.isMobileModeActive()).toBe(true);
    expect(mobileSupport.isTouchPacingAssistActive()).toBe(true);

    // Hardware keyboard input suspends touch pacing assist until user summons touch keys again
    mobileSupport.notePhysicalKeyboardInput();
    expect(mobileSupport.getState().physicalKeyboardDetected).toBe(true);
    expect(mobileSupport.isTouchPacingAssistActive()).toBe(false);

    mobileSupport.clearPhysicalKeyboardDetected();
    expect(mobileSupport.isTouchPacingAssistActive()).toBe(true);

    mobileSupport.chooseDesktopControls();
    expect(mobileSupport.isMobileModeActive()).toBe(false);
  });
});
