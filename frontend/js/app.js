const { createApp } = Vue;

createApp({
    data() {
        return {
            ws: null,
            alertActive: false,
            alertText: '',
            ready: false, // ← 页面是否准备好
        };
    },
    methods: {
        async unlockAudioAndStart() {
            // 播放一个空语音，激活浏览器音频权限
            const utter = new SpeechSynthesisUtterance('初始化');
            utter.volume = 0;
            utter.rate = 2;
            speechSynthesis.speak(utter);

            // 可选：获取语音识别权限（移动端某些设备要求点击）
            try {
                const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (SR) {
                    const rec = new SR();
                    rec.lang = 'zh-CN';
                    rec.start();
                    rec.abort();
                }
            } catch { }

            this.ready = true;
            this.initWebSocket();
        },

        initWebSocket() {
            const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
            const host = location.hostname;
            const port = '8765';
            const path = '/ws';
            const url = `${protocol}://${host}:${port}${path}`;
            console.log('WS URL =', url);
            this.ws = new WebSocket(url);

            this.ws.onopen = () => console.log('WebSocket 已连接');
            this.ws.onmessage = e => this.handleFallAlert(e.data);
            this.ws.onerror = err => console.error('WebSocket 错误', err);
            this.ws.onclose = () => {
                console.log('WS 连接关闭，5s 后重试');
                setTimeout(() => this.initWebSocket(), 5000);
            };
        },
        speak(text) {
            return new Promise((resolve, reject) => {
                // ❗中断之前的播报
                speechSynthesis.cancel();

                const utter = new SpeechSynthesisUtterance(text);
                utter.lang = 'zh-CN';

                utter.onend = () => resolve();   // ✅ 正常播报完毕
                utter.onerror = (e) => {
                    console.warn('语音播报失败:', e);
                    resolve(); // ❗错误也 resolve，让流程继续
                };

                // ❗播放
                speechSynthesis.speak(utter);
            });
        },
        async handleFallAlert(msg) {
            if (msg !== 'fall_detected') return;

            this.alertActive = true;
            this.alertText = '检测到跌倒，请说“没事”或“需要帮助”。';

            // 1. 播报提示语（await 等待结束）
            try {
                await this.speak(this.alertText);
            } catch (e) {
                console.warn('语音播报失败:', e);
            }

            // 2. 开始语音识别（10秒）
            const transcript = await this.recognizeSpeech(10000);

            // 3. 分析识别结果
            if (transcript.includes('没事')) {
                this.alertText = '已识别“没事”，无需帮助。';
            } else {
                this.alertText = '未识别“没事”，播放蜂鸣声！';
                speechSynthesis.cancel(); // 强制关闭语音
                new Audio('assets/beep.wav').play();
            }
        },

        recognizeSpeech(timeout) {
            return new Promise(resolve => {
                const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (!SR) {
                    console.warn('该浏览器不支持语音识别');
                    return resolve('');
                }
                const rec = new SR();
                rec.lang = 'zh-CN';
                rec.interimResults = false;
                rec.maxAlternatives = 1;
                let done = false;

                rec.onresult = e => {
                    if (!done) {
                        done = true;
                        resolve(e.results[0][0].transcript.trim());
                    }
                };
                rec.onerror = () => {
                    if (!done) {
                        done = true;
                        resolve('');
                    }
                };
                rec.start();

                setTimeout(() => {
                    if (!done) {
                        done = true;
                        rec.abort();
                        resolve('');
                    }
                }, timeout);
            });
        }
    }
}).mount('#app');
