import React, { useEffect, useRef, useState, useCallback } from 'react';
import { securityAPI, SecurityConfig } from '../api/security';
import { useExamStore } from '../store/examStore';

interface SecurityMonitorProps {
  sessionId: number;
  onViolation?: (violationType: string, count: number) => void;
  onAutoSubmit?: () => void;
}

export const ExamSecurity: React.FC<SecurityMonitorProps> = ({
  sessionId,
  onViolation,
  onAutoSubmit,
}) => {
  const [config, setConfig] = useState<SecurityConfig | null>(null);
  const [violationCounts, setViolationCounts] = useState<Record<string, number>>({});
  const [totalViolations, setTotalViolations] = useState(0);
  const [inactivityTimer, setInactivityTimer] = useState<NodeJS.Timeout | null>(null);
  const [inactivityWarningShown, setInactivityWarningShown] = useState(false);
  const isFullscreenRef = useRef(true);
  const isVisibleRef = useRef(true);
  const lastActivityRef = useRef(Date.now());
  const devtoolsCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const devtoolsOpenRef = useRef(false);

  // Load security configuration
  useEffect(() => {
    const loadConfig = async () => {
      try {
        const securityConfig = await securityAPI.getSecurityConfig();
        setConfig(securityConfig);
      } catch (error) {
        console.error('Failed to load security config:', error);
      }
    };

    loadConfig();
  }, []);

  // Log violation to backend
  const logViolation = useCallback(
    async (violationType: string, description?: string, severity: number = 1) => {
      try {
        const violation = await securityAPI.logViolation(
          sessionId,
          violationType,
          description,
          severity
        );

        // Update local counts
        setViolationCounts(prev => ({
          ...prev,
          [violationType]: (prev[violationType] || 0) + 1,
        }));

        const newTotal = totalViolations + 1;
        setTotalViolations(newTotal);

        if (onViolation) {
          onViolation(violationType, newTotal);
        }

        // Check if should auto-submit
        if (
          config?.auto_submit_on_violation &&
          newTotal >= config.auto_submit_after_violations
        ) {
          if (onAutoSubmit) {
            onAutoSubmit();
          }
        }
      } catch (error) {
        console.error('Failed to log violation:', error);
      }
    },
    [sessionId, config, totalViolations, onViolation, onAutoSubmit]
  );

  // Fullscreen detection
  useEffect(() => {
    if (!config?.enforce_fullscreen) return;

    const handleFullscreenChange = () => {
      const isFullscreen =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement;

      const wasFullscreen = isFullscreenRef.current;
      isFullscreenRef.current = !!isFullscreen;

      if (wasFullscreen && !isFullscreen) {
        logViolation('fullscreen_exit', 'Student exited fullscreen mode', 2);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, [config?.enforce_fullscreen, logViolation]);

  // Tab switching detection
  useEffect(() => {
    if (!config?.detect_tab_switch) return;

    const handleVisibilityChange = () => {
      const isVisible = !document.hidden;
      const wasVisible = isVisibleRef.current;
      isVisibleRef.current = isVisible;

      if (wasVisible && !isVisible) {
        logViolation('tab_switch', 'Student switched to another tab', 2);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [config?.detect_tab_switch, logViolation]);

  // Window blur detection
  useEffect(() => {
    if (!config?.detect_window_blur) return;

    const handleBlur = () => {
      logViolation('window_blur', 'Student window lost focus', 1);
    };

    const handleFocus = () => {
      // Reset inactivity timer on focus
      lastActivityRef.current = Date.now();
      setInactivityWarningShown(false);
    };

    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, [config?.detect_window_blur, logViolation]);

  // Copy/Paste blocking
  useEffect(() => {
    if (!config?.block_copy_paste) return;

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      logViolation('copy_attempt', 'Student attempted to copy', 1);
    };

    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
      logViolation('paste_attempt', 'Student attempted to paste', 1);
    };

    const handleCut = (e: ClipboardEvent) => {
      e.preventDefault();
      logViolation('copy_attempt', 'Student attempted to cut', 1);
    };

    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('cut', handleCut);

    return () => {
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('cut', handleCut);
    };
  }, [config?.block_copy_paste, logViolation]);

  // Right-click blocking
  useEffect(() => {
    if (!config?.block_right_click) return;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      logViolation('right_click', 'Student attempted right-click', 1);
    };

    document.addEventListener('contextmenu', handleContextMenu);
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [config?.block_right_click, logViolation]);

  // DevTools detection
  useEffect(() => {
    if (!config?.detect_devtools) return;

    const detectDevTools = () => {
      const threshold = 160;
      const devtools = {
        open: false,
        orientation: 'vertical',
      };

      const checkDevTools = () => {
        const widthThreshold = window.outerWidth - window.innerWidth > threshold;
        const heightThreshold = window.outerHeight - window.innerHeight > threshold;

        if (widthThreshold || heightThreshold) {
          if (!devtoolsOpenRef.current) {
            devtoolsOpenRef.current = true;
            logViolation('devtools_open', 'Developer tools opened', 3);
          }
        } else {
          devtoolsOpenRef.current = false;
        }
      };

      checkDevTools();
    };

    devtoolsCheckIntervalRef.current = setInterval(detectDevTools, 1000);

    return () => {
      if (devtoolsCheckIntervalRef.current) {
        clearInterval(devtoolsCheckIntervalRef.current);
      }
    };
  }, [config?.detect_devtools, logViolation]);

  // Keyboard shortcut blocking
  useEffect(() => {
    if (!config?.block_keyboard_shortcuts) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const ctrlKey = isMac ? e.metaKey : e.ctrlKey;

      // Block common shortcuts
      const blockedShortcuts = [
        { key: 'F12', name: 'F12' }, // DevTools
        { key: 'I', ctrl: true, name: 'Ctrl+I' }, // DevTools
        { key: 'J', ctrl: true, name: 'Ctrl+J' }, // DevTools
        { key: 'K', ctrl: true, name: 'Ctrl+K' }, // DevTools
        { key: 'C', ctrl: true, name: 'Ctrl+C' }, // Copy
        { key: 'V', ctrl: true, name: 'Ctrl+V' }, // Paste
        { key: 'X', ctrl: true, name: 'Ctrl+X' }, // Cut
        { key: 'A', ctrl: true, name: 'Ctrl+A' }, // Select All
        { key: 'S', ctrl: true, name: 'Ctrl+S' }, // Save
        { key: 'P', ctrl: true, name: 'Ctrl+P' }, // Print
        { key: 'U', ctrl: true, name: 'Ctrl+U' }, // View Source
      ];

      for (const shortcut of blockedShortcuts) {
        if (
          e.key.toUpperCase() === shortcut.key.toUpperCase() &&
          (shortcut.ctrl === undefined || ctrlKey === shortcut.ctrl)
        ) {
          e.preventDefault();
          logViolation('keyboard_shortcut', `Blocked shortcut: ${shortcut.name}`, 1);
          break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [config?.block_keyboard_shortcuts, logViolation]);

  // Inactivity tracking
  useEffect(() => {
    if (!config?.track_inactivity) return;

    const handleActivity = () => {
      lastActivityRef.current = Date.now();
      setInactivityWarningShown(false);
    };

    const checkInactivity = () => {
      if (document.hidden) return; // Don't check when tab is hidden

      const inactivityMs = Date.now() - lastActivityRef.current;
      const warningMs = config.inactivity_warning_minutes * 60 * 1000;
      const timeoutMs = config.inactivity_timeout_minutes * 60 * 1000;

      if (inactivityMs >= timeoutMs) {
        logViolation(
          'inactivity',
          `Student inactive for ${config.inactivity_timeout_minutes} minutes`,
          2
        );
      } else if (inactivityMs >= warningMs && !inactivityWarningShown) {
        setInactivityWarningShown(true);
      }
    };

    const inactivityCheckInterval = setInterval(checkInactivity, 30000); // Check every 30 seconds

    document.addEventListener('mousedown', handleActivity);
    document.addEventListener('keydown', handleActivity);
    document.addEventListener('scroll', handleActivity);
    document.addEventListener('touchstart', handleActivity);

    return () => {
      clearInterval(inactivityCheckInterval);
      document.removeEventListener('mousedown', handleActivity);
      document.removeEventListener('keydown', handleActivity);
      document.removeEventListener('scroll', handleActivity);
      document.removeEventListener('touchstart', handleActivity);
    };
  }, [config?.track_inactivity, config?.inactivity_warning_minutes, config?.inactivity_timeout_minutes, inactivityWarningShown, logViolation]);

  // Prevent multiple windows
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      // This helps prevent opening exam in multiple windows
      sessionStorage.setItem(`exam_${sessionId}_active`, 'true');
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [sessionId]);

  // Disable drag and drop
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      logViolation('drag_drop_attempt', 'Student attempted drag and drop', 1);
    };

    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('drop', handleDrop);

    return () => {
      document.removeEventListener('dragover', handleDragOver);
      document.removeEventListener('drop', handleDrop);
    };
  }, [logViolation]);

  // Disable printing
  useEffect(() => {
    const handleBeforePrint = () => {
      logViolation('print_attempt', 'Student attempted to print', 1);
    };

    window.addEventListener('beforeprint', handleBeforePrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
    };
  }, [logViolation]);

  return null; // This is a monitoring component, doesn't render anything
};

export default ExamSecurity;
