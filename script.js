(() => {
  const video = document.getElementById('video');
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const cameraScreen = document.getElementById('cameraScreen');
  const previewScreen = document.getElementById('previewScreen');
  const previewImage = document.getElementById('previewImage');
  const statusEl = document.getElementById('status');
  const captureBtn = document.getElementById('captureBtn');
  const switchBtn = document.getElementById('switchBtn');
  const flashBtn = document.getElementById('flashBtn');
  const retakeBtn = document.getElementById('retakeBtn');
  const saveBtn = document.getElementById('saveBtn');
  const shareBtn = document.getElementById('shareBtn');

  let stream = null;
  let facingMode = 'environment';
  let photoBlob = null;
  let photoUrl = null;
  let locationText = '';
  let torchOn = false;
  let activeTrack = null;

  const focusIndicator = document.createElement('div');
  focusIndicator.id = 'focusIndicator';
  focusIndicator.className = 'focus-indicator';
  cameraScreen.appendChild(focusIndicator);

  function setStatus(message) { statusEl.textContent = message; }

  async function startCamera() {
    stopCamera();
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('Trình duyệt không hỗ trợ camera hoặc chưa dùng HTTPS');
      alert('Không thể truy cập camera. Hãy mở trang bằng HTTPS trên Safari và cho phép quyền Camera.');
      return;
    }
    setStatus('Đang mở camera…');
    try {
      const constraints = {
        audio: false,
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 4032 },
          height: { ideal: 3024 }
        }
      };
      stream = await navigator.mediaDevices.getUserMedia(constraints);
      video.srcObject = stream;
      activeTrack = stream.getVideoTracks()[0];
      await video.play();
      setStatus(facingMode === 'environment' ? 'Camera sau' : 'Camera trước');
      updateFlashAvailability();
      // Request location only after camera has started; denial does not block photography.
      requestLocation();
    } catch (err) {
      console.error(err);
      setStatus('Không mở được camera');
      let msg = 'Không mở được camera. Hãy kiểm tra quyền Camera trong cài đặt Safari.';
      if (err.name === 'NotAllowedError') msg = 'Anh hãy cấp quyền Camera cho Safari rồi tải lại trang.';
      if (err.name === 'NotFoundError') msg = 'Không tìm thấy camera trên thiết bị.';
      alert(msg);
    }
  }

  function stopCamera() {
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    activeTrack = null;
    torchOn = false;
  }

  function updateFlashAvailability() {
    const caps = activeTrack?.getCapabilities?.() || {};
    flashBtn.disabled = !caps.torch;
    flashBtn.style.opacity = caps.torch ? '1' : '.35';
  }

  async function requestLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(async pos => {
      const { latitude, longitude } = pos.coords;
      locationText = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
      // Reverse geocoding is intentionally not sent to a third-party service.
    }, () => { locationText = ''; }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
  }

  function formatDate(d) {
    const weekdays = ['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
    const pad = n => String(n).padStart(2, '0');
    return {
      time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
      date: `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`,
      day: weekdays[d.getDay()]
    };
  }

  function drawWatermark(width, height, capturedAt) {
    const scale = Math.max(1, width / 1200);
    const margin = Math.round(24 * scale);
    const f = formatDate(capturedAt);
    const timeFont = Math.round(81 * scale); // 3x the previous 27px base size
    const infoFont = Math.round(15 * scale);

    ctx.save();
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,.9)';
    ctx.shadowBlur = 6 * scale;
    ctx.shadowOffsetY = 2 * scale;
    ctx.fillStyle = '#fff';

    // Large time, with date and GPS stacked beneath it.
    const gpsY = height - margin;
    const dateY = gpsY - infoFont * 1.45;
    const timeY = dateY - infoFont * 1.45;

    ctx.textAlign = 'left';
    ctx.font = `700 ${timeFont}px -apple-system, BlinkMacSystemFont, Arial, sans-serif`;
    ctx.fillText(f.time, margin, timeY);

    ctx.font = `500 ${infoFont}px -apple-system, BlinkMacSystemFont, Arial, sans-serif`;
    ctx.fillText(`${f.date}  |  ${f.day}`, margin, dateY);
    if (locationText) {
      ctx.fillText(`GPS: ${locationText}`, margin, gpsY);
    }

    ctx.textAlign = 'right';
    ctx.font = `700 ${Math.round(infoFont*.9)}px -apple-system, BlinkMacSystemFont, Arial, sans-serif`;
    ctx.fillText('CAMERA', width - margin, gpsY);
    ctx.restore();
  }

  // Best-effort tap-to-focus. The browser/OS decides whether manual focus
  // controls are exposed; iOS Safari may keep autofocus under system control.
  async function focusAt(clientX, clientY) {
    const marker = document.getElementById('focusIndicator');
    const rect = cameraScreen.getBoundingClientRect();
    if (marker) {
      marker.style.left = `${clientX - rect.left}px`;
      marker.style.top = `${clientY - rect.top}px`;
      marker.classList.remove('show');
      void marker.offsetWidth;
      marker.classList.add('show');
    }

    if (!activeTrack?.applyConstraints) return;
    try {
      const caps = activeTrack.getCapabilities?.() || {};
      if (Array.isArray(caps.focusMode) && caps.focusMode.includes('single-shot')) {
        await activeTrack.applyConstraints({ advanced: [{ focusMode: 'single-shot' }] });
      } else if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
        await activeTrack.applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
      }
    } catch (err) {
      // Unsupported focus controls are normal on some iOS Safari versions.
      console.debug('Manual focus is not exposed by this browser.', err);
    }
  }

  async function capturePhoto() {
    if (!video.videoWidth || !video.videoHeight) {
      alert('Camera chưa sẵn sàng. Vui lòng thử lại.');
      return;
    }
    captureBtn.disabled = true;
    setStatus('Đang xử lý ảnh…');
    try {
      // Capture at the native resolution supplied by the camera stream.
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      drawWatermark(canvas.width, canvas.height, new Date());
      photoBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.96));
      if (!photoBlob) throw new Error('Không tạo được ảnh');

      // Stop the camera while the iOS share sheet is open.
      stopCamera();
      setStatus('Chọn “Lưu hình ảnh” trong bảng chia sẻ…');
      await sharePhoto();

      // Once the share sheet closes (or the fallback download starts), return
      // directly to the live camera so the user can take the next photo.
      previewScreen.classList.add('hidden');
      cameraScreen.classList.remove('hidden');
      setStatus('Đang mở lại camera…');
      await startCamera();
    } catch (err) {
      console.error(err);
      alert('Có lỗi khi xử lý ảnh. Vui lòng chụp lại.');
      cameraScreen.classList.remove('hidden');
      previewScreen.classList.add('hidden');
      await startCamera();
    } finally {
      captureBtn.disabled = false;
    }
  }

  function downloadPhoto() {
    if (!photoBlob) return;
    const url = URL.createObjectURL(photoBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Camera-${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function sharePhoto() {
    if (!photoBlob) return;
    const file = new File([photoBlob], `Camera-${Date.now()}.jpg`, { type: 'image/jpeg' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], title: 'Ảnh vừa chụp' });
      } else {
        // Browser fallback: trigger the download automatically.
        downloadPhoto();
      }
    } catch (err) {
      // Closing/cancelling the iOS share sheet is not an application error.
      if (err.name !== 'AbortError') {
        console.error(err);
        downloadPhoto();
      }
    }
  }

  // Tap the live preview to request focus at that point where supported.
  cameraScreen.addEventListener('pointerdown', event => {
    if (event.target.closest('button')) return;
    if (previewScreen.classList.contains('hidden') && stream) {
      focusAt(event.clientX, event.clientY);
    }
  });

  captureBtn.addEventListener('click', capturePhoto);
  switchBtn.addEventListener('click', async () => {
    facingMode = facingMode === 'environment' ? 'user' : 'environment';
    await startCamera();
  });
  flashBtn.addEventListener('click', async () => {
    if (!activeTrack) return;
    try {
      torchOn = !torchOn;
      await activeTrack.applyConstraints({ advanced: [{ torch: torchOn }] });
      flashBtn.textContent = torchOn ? 'ϟ ON' : 'ϟ';
    } catch (e) {
      torchOn = false;
      alert('Đèn flash không được Safari hoặc camera hỗ trợ.');
    }
  });
  retakeBtn.addEventListener('click', () => {
    previewScreen.classList.add('hidden');
    cameraScreen.classList.remove('hidden');
    startCamera();
  });
  saveBtn.addEventListener('click', downloadPhoto);
  shareBtn.addEventListener('click', sharePhoto);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopCamera();
    else if (previewScreen.classList.contains('hidden') && !stream) startCamera();
  });
  window.addEventListener('pagehide', stopCamera);

  startCamera();
})();
