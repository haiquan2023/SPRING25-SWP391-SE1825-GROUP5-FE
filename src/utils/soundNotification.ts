/**
 * Sound Notification Utilities
 * Play sound when receiving new messages
 */

let audioContext: AudioContext | null = null
let isEnabled = true

/**
 * Initialize audio context (for browsers that require user interaction)
 */
export const initAudioContext = () => {
  if (!audioContext && typeof AudioContext !== 'undefined') {
    audioContext = new AudioContext()
  }
}

/**
 * Play notification sound using Web Audio API
 * Falls back to Audio element if Web Audio API not available
 */
export const playNotificationSound = async () => {
  if (!isEnabled) return

  try {
    // Method 1: Try Web Audio API (more reliable)
    if (audioContext) {
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      // Create pleasant notification sound
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.1)

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15)

      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.15)

      return
    }

    // Method 2: Fallback to base64 audio
    // Short notification beep encoded as base64
    const audio = new Audio(
      'data:audio/wav;base64,UklGRhwAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQAAAAA='
    )
    audio.volume = 0.5
    await audio.play()
  } catch (error) {
    // Silent fail - user might not have interacted with page yet
    console.log('Could not play notification sound:', error)
  }
}

/**
 * Play sound for new message (with debounce to prevent spam)
 */
let lastSoundTime = 0
const SOUND_DEBOUNCE_MS = 1000 // Max 1 sound per second

export const playMessageSound = () => {
  const now = Date.now()
  if (now - lastSoundTime < SOUND_DEBOUNCE_MS) {
    return // Skip if sound played recently
  }

  lastSoundTime = now
  playNotificationSound()
}

/**
 * Enable sound notifications
 */
export const enableSound = () => {
  isEnabled = true
  // Save preference
  localStorage.setItem('soundNotificationsEnabled', 'true')
}

/**
 * Disable sound notifications
 */
export const disableSound = () => {
  isEnabled = false
  // Save preference
  localStorage.setItem('soundNotificationsEnabled', 'false')
}

/**
 * Toggle sound notifications
 */
export const toggleSound = (): boolean => {
  isEnabled = !isEnabled
  localStorage.setItem('soundNotificationsEnabled', isEnabled.toString())
  return isEnabled
}

/**
 * Check if sound is enabled
 */
export const isSoundEnabled = (): boolean => {
  // Load from localStorage on first call
  const saved = localStorage.getItem('soundNotificationsEnabled')
  if (saved !== null) {
    isEnabled = saved === 'true'
  }
  return isEnabled
}

/**
 * Request notification permissions (for desktop notifications)
 */
export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!('Notification' in window)) {
    return false
  }

  if (Notification.permission === 'granted') {
    return true
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission()
    return permission === 'granted'
  }

  return false
}

/**
 * Show desktop notification
 */
export const showDesktopNotification = (title: string, body: string, icon?: string) => {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return
  }

  const notification = new Notification(title, {
    body,
    icon: icon || '/logo.png',
    badge: '/logo.png',
    tag: 'chat-message', // Prevents duplicate notifications
    requireInteraction: false,
    silent: false
  })

  // Auto close after 5 seconds
  setTimeout(() => notification.close(), 5000)

  // Handle click
  notification.onclick = () => {
    window.focus()
    notification.close()
  }
}

// Initialize on load
if (typeof window !== 'undefined') {
  // Load saved preference
  const saved = localStorage.getItem('soundNotificationsEnabled')
  if (saved !== null) {
    isEnabled = saved === 'true'
  }

  // Try to init audio context on first user interaction
  const initOnInteraction = () => {
    initAudioContext()
    document.removeEventListener('click', initOnInteraction)
    document.removeEventListener('keydown', initOnInteraction)
  }

  document.addEventListener('click', initOnInteraction, { once: true })
  document.addEventListener('keydown', initOnInteraction, { once: true })
}
