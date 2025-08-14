// Global variables
let app;
let model;
let currentAudio;

// Model configuration
const MODEL_CONFIG = {
    path: 'models/CyanSD/CyanSD.model3.json',
    scale: 1,
    position: { x: 0.5, y: 1 } // Center horizontally, bottom vertically
};

// Available expressions from your model
const EXPRESSIONS = [
    'Happy', 'Angry', 'Sad', 'Surprised', 'Wink', 'Blushed', 
    'Fish', 'Heart', 'Kazoo', 'Mad', 'Puzzled', 'StarryEye', 
    'V_eyes', 'Troubled', 'HeartEye'
];

// Initialize the application
async function init() {
    try {
        console.log('Initializing Live2D Avatar...');
        
        // Create PIXI application
        const canvas = document.getElementById('live2d-canvas');
        app = new PIXI.Application({
            view: canvas,
            width: canvas.clientWidth,
            height: canvas.clientHeight,
            backgroundColor: 0x000000,
            backgroundAlpha: 0, // Transparent background
            antialias: true,
            resolution: window.devicePixelRatio || 1,
            autoDensity: true
        });

        // Load Live2D model
        await loadModel();
        
        // Setup interactions
        setupInteractions();
        
        // Setup resize handler
        setupResize();
        
        console.log('Live2D Avatar initialized successfully!');
        
    } catch (error) {
        console.error('Failed to initialize Live2D Avatar:', error);
        showError('Failed to load Live2D model. Please check the console for details.');
    }
}

// Load the Live2D model
async function loadModel() {
    try {
        console.log('Loading model from:', MODEL_CONFIG.path);
        
        // Load model using pixi-live2d-display-lipsyncpatch
        model = await PIXI.live2d.Live2DModel.from(MODEL_CONFIG.path, {
            ticker: PIXI.Ticker.shared
        });
        
        // Add model to stage
        app.stage.addChild(model);
        
        // Set anchor point to center-bottom
        model.anchor.set(0.5, 1);
        
        // Position and scale model
        updateModelTransform();
        
        // Enable interactions
        model.interactive = true;
        model.buttonMode = true;
        
        console.log('Model loaded successfully');
        console.log('Available expressions:', model.internalModel.motionManager.expressionManager?.definitions || 'None');
        console.log('Available motions:', Object.keys(model.internalModel.motionManager.definitions || {}));
        
        // Play default idle motion
        if (model.motion) {
            model.motion('Idle', 0, 1);
        }
        
    } catch (error) {
        console.error('Error loading model:', error);
        throw error;
    }
}

// Update model position and scale
function updateModelTransform() {
    if (!model || !app) return;
    
    const scale = MODEL_CONFIG.scale;
    model.scale.set(scale);
    
    // Position model
    model.x = app.screen.width * MODEL_CONFIG.position.x;
    model.y = app.screen.height * MODEL_CONFIG.position.y;
}

// Setup model interactions
function setupInteractions() {
    if (!model) return;
    
    // Handle click events on model
    model.on('pointerdown', (event) => {
        const point = event.data.global;
        
        // Test for hit areas
        const hitAreas = model.hitTest(point.x, point.y);
        
        if (hitAreas.includes('Head')) {
            // Random expression on head tap
            const randomExpression = EXPRESSIONS[Math.floor(Math.random() * EXPRESSIONS.length)];
            setExpression(randomExpression);
            
            // Play head tap motion if available
            if (model.motion) {
                model.motion('TapHead', 0, 2);
            }
        } else if (hitAreas.includes('Body')) {
            // Random motion on body tap
            if (model.motion) {
                model.motion('TapBody', 0, 2);
            }
        }
    });
    
    // Mouse tracking (optional - for eye following)
    app.stage.interactive = true;
    app.stage.on('pointermove', (event) => {
        if (model && model.internalModel) {
            const point = event.data.global;
            const modelBounds = model.getBounds();
            
            // Calculate relative position for eye tracking
            const relativeX = (point.x - modelBounds.x) / modelBounds.width;
            const relativeY = (point.y - modelBounds.y) / modelBounds.height;
            
            // Update eye tracking parameters (if supported by model)
            try {
                if (model.internalModel.coreModel) {
                    model.internalModel.coreModel.setParameterValueByIndex(0, (relativeX - 0.5) * 60); // Eye X
                    model.internalModel.coreModel.setParameterValueByIndex(1, -(relativeY - 0.5) * 60); // Eye Y
                }
            } catch (e) {
                // Eye tracking not supported
            }
        }
    });
}

// Setup window resize handler
function setupResize() {
    function resize() {
        if (!app || !model) return;
        
        const canvas = document.getElementById('live2d-canvas');
        app.renderer.resize(canvas.clientWidth, canvas.clientHeight);
        updateModelTransform();
    }
    
    window.addEventListener('resize', resize);
    
    // Create a ResizeObserver for more accurate container resizing
    if (window.ResizeObserver) {
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(document.getElementById('live2d-container'));
    }
}

// Expression control functions
function setExpression(expressionName) {
    if (!model || !expressionName) return;
    
    try {
        console.log('Setting expression:', expressionName);
        
        if (model.expression) {
            model.expression(expressionName);
        } else if (model.internalModel && model.internalModel.motionManager.expressionManager) {
            model.internalModel.motionManager.expressionManager.setExpression(expressionName);
        }
        
        console.log('Expression set successfully');
    } catch (error) {
        console.error('Failed to set expression:', error);
    }
}

// Motion control functions
function playMotion(motionGroup, index = 0, priority = 2) {
    if (!model || !motionGroup) return;
    
    try {
        console.log('Playing motion:', motionGroup);
        
        if (model.motion) {
            model.motion(motionGroup, index, priority);
        }
        
        console.log('Motion played successfully');
    } catch (error) {
        console.error('Failed to play motion:', error);
    }
}

// Speech and lip sync functions
function speakText() {
    const text = document.getElementById('speech-text').value.trim();
    if (!text) {
        alert('Please enter some text to speak');
        return;
    }
    
    // Use Web Speech API for text-to-speech
    if ('speechSynthesis' in window) {
        // Stop any current speech
        speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.8;
        utterance.pitch = 1.2; // Higher pitch for anime-like voice
        utterance.volume = 0.8;
        
        // Create audio blob for lip sync
        speechSynthesis.speak(utterance);
        
        // Since we can't directly get audio data from speechSynthesis,
        // we'll simulate lip sync timing
        simulateLipSync(text.length * 100); // Rough estimate
        
    } else {
        alert('Speech synthesis not supported in this browser');
    }
}

function playAudioFile(input) {
    const file = input.files[0];
    if (!file) return;
    
    const audioUrl = URL.createObjectURL(file);
    speakWithLipSync(audioUrl);
}

function speakWithLipSync(audioUrl, options = {}) {
    if (!model || !model.speak) {
        console.error('Model does not support lip sync');
        return;
    }
    
    try {
        console.log('Speaking with lip sync:', audioUrl);
        
        // Stop current audio
        if (currentAudio) {
            currentAudio.pause();
            currentAudio.src = '';
        }
        
        // Use the lip sync functionality
        model.speak(audioUrl, {
            volume: options.volume || 1.0,
            expression: options.expression || null,
            resetExpression: options.resetExpression !== false,
            crossOrigin: "anonymous",
            onFinish: () => {
                console.log('Speech finished');
                URL.revokeObjectURL(audioUrl); // Clean up blob URL
            },
            onError: (error) => {
                console.error('Speech error:', error);
            }
        });
        
    } catch (error) {
        console.error('Failed to speak with lip sync:', error);
    }
}

// Simulate lip sync for text-to-speech (fallback method)
function simulateLipSync(duration) {
    if (!model || !model.internalModel) return;
    
    const startTime = Date.now();
    const lipSyncInterval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const progress = elapsed / duration;
        
        if (progress >= 1) {
            clearInterval(lipSyncInterval);
            return;
        }
        
        // Generate pseudo-random mouth movement
        const intensity = Math.sin(elapsed * 0.01) * 0.5 + 0.5;
        const mouthValue = Math.random() * intensity;
        
        try {
            // Try to set mouth parameter
            if (model.internalModel.coreModel) {
                const mouthIndex = model.internalModel.coreModel.getParameterIndex('ParamMouthOpenY');
                if (mouthIndex >= 0) {
                    model.internalModel.coreModel.setParameterValueByIndex(mouthIndex, mouthValue);
                }
            }
        } catch (e) {
            // Mouth parameter not found or not supported
        }
    }, 50); // Update every 50ms
}

// Model control functions
function updateScale(value) {
    MODEL_CONFIG.scale = parseFloat(value);
    updateModelTransform();
}

function resetPosition() {
    MODEL_CONFIG.position = { x: 0.5, y: 1 };
    MODEL_CONFIG.scale = 1;
    document.getElementById('scale-slider').value = 1;
    updateModelTransform();
}

// Utility functions
function showError(message) {
    const container = document.getElementById('live2d-container');
    container.innerHTML = `<div class="loading" style="color: red;">Error: ${message}</div>`;
}

// Initialize everything when the page loads
document.addEventListener('DOMContentLoaded', () => {
    // Show loading message
    const container = document.getElementById('live2d-container');
    container.innerHTML = '<div class="loading">Loading Live2D Avatar...</div>';
    
    // Wait a bit to ensure all libraries are loaded
    setTimeout(init, 1000);
});

// Make functions globally available
window.setExpression = setExpression;
window.playMotion = playMotion;
window.speakText = speakText;
window.playAudioFile = playAudioFile;
window.updateScale = updateScale;
window.resetPosition = resetPosition;
