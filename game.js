import * as THREE from 'three';

// 1. Сцена, камера и рендер
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x74b9ff);
scene.fog = new THREE.Fog(0x74b9ff, 15, 60);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 4.5, 8);
camera.lookAt(0, 1, -4);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

// 2. Освещение
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(10, 20, 10);
scene.add(sun);
scene.add(new THREE.AmbientLight(0xffffff, 0.6));

// 3. Океан и пирс (остров)
const waterGeo = new THREE.PlaneGeometry(120, 120, 32, 32);
const waterMat = new THREE.MeshStandardMaterial({ color: 0x0984e3, roughness: 0.2, metalness: 0.1 });
const water = new THREE.Mesh(waterGeo, waterMat);
water.rotation.x = -Math.PI / 2;
scene.add(water);

const pier = new THREE.Mesh(
    new THREE.BoxGeometry(4, 1, 6),
    new THREE.MeshStandardMaterial({ color: 0x8d5524 })
);
pier.position.set(0, 0.4, 5);
scene.add(pier);

// 4. Удочка и поплавок
const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.08, 3.5),
    new THREE.MeshStandardMaterial({ color: 0x2d3436 })
);
rod.position.set(0.8, 2.2, 4.2);
rod.rotation.x = -0.6;
scene.add(rod);

const bobber = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xff3b30 })
);
bobber.visible = false;
scene.add(bobber);

// 5. Логика рыбалки (как в Fisch)
let state = 'IDLE'; // IDLE -> CASTING -> BITE -> REELING
let coins = 0;
let biteTimer = null;

// Параметры мини-игры
let zoneX = 0;
let fishX = 120;
let fishTargetX = 120;
let catchProgress = 30;
let holding = false;

const fishes = [
    { name: 'Карась', price: 15, speed: 1.5 },
    { name: 'Лосось', price: 40, speed: 2.5 },
    { name: 'Акула-молот', price: 120, speed: 3.8 },
    { name: 'Мифический Левиафан', price: 500, speed: 5.0 }
];
let currentFish = fishes[0];

const btn = document.getElementById('action-btn');
const statusEl = document.getElementById('status');
const coinsEl = document.getElementById('coins');
const minigameEl = document.getElementById('minigame');
const zoneEl = document.getElementById('catch-zone');
const fishEl = document.getElementById('fish-icon');
const progressEl = document.getElementById('progress-fill');

btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    holding = true;

    if (state === 'IDLE') {
        state = 'CASTING';
        bobber.visible = true;
        bobber.position.set((Math.random() - 0.5) * 4, 0.05, -3 - Math.random() * 4);
        btn.textContent = '⏳ ЖДЁМ КЛЁВ...';
        statusEl.textContent = 'Поплавок в воде... жди!';

        biteTimer = setTimeout(() => {
            state = 'BITE';
            currentFish = fishes[Math.floor(Math.random() * fishes.length)];
            statusEl.textContent = `❗ КЛЮЁТ: ${currentFish.name}! ЖМИ ТЯНУТЬ!`;
            btn.textContent = '🔥 ТЯНУТЬ!';
            btn.style.background = '#d63031';
        }, 2000 + Math.random() * 3000);
    } else if (state === 'BITE') {
        state = 'REELING';
        catchProgress = 35;
        zoneX = 80;
        fishX = 120;
        minigameEl.classList.remove('hidden');
        btn.textContent = '⬆️ УДЕРЖИВАЙ!';
        btn.style.background = '#00b894';
    }
});

window.addEventListener('pointerup', () => { holding = false; });

// 6. Игровой цикл
let clock = new THREE.Clock();
function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    // Анимация поплавка на волнах
    if (bobber.visible) {
        bobber.position.y = Math.sin(t * 4) * 0.08 + (state === 'BITE' ? -0.15 : 0.05);
    }

    // Мини-игра вываживания (как в Fisch)
    if (state === 'REELING') {
        if (holding) zoneX = Math.min(196, zoneX + 4.2);
        else zoneX = Math.max(0, zoneX - 3.5);

        if (Math.abs(fishX - fishTargetX) < 5) {
            fishTargetX = Math.random() * 240;
        }
        fishX += Math.sign(fishTargetX - fishX) * currentFish.speed;

        zoneEl.style.left = zoneX + 'px';
        fishEl.style.left = fishX + 'px';

        // Проверка попадания рыбы в зелёную зону
        if (fishX >= zoneX - 10 && fishX <= zoneX + 75) {
            catchProgress += 0.45;
        } else {
            catchProgress -= 0.35;
        }
        progressEl.style.width = Math.max(0, Math.min(100, catchProgress)) + '%';

        if (catchProgress >= 100) {
            coins += currentFish.price;
            coinsEl.textContent = `Монеты: ${coins} 💰`;
            statusEl.textContent = `🎉 Поймано: ${currentFish.name} (+${currentFish.price} 💰)`;
            resetFishing();
        } else if (catchProgress <= 0) {
            statusEl.textContent = `💨 ${currentFish.name} сорвалась!`;
            resetFishing();
        }
    }

    renderer.render(scene, camera);
}

function resetFishing() {
    state = 'IDLE';
    bobber.visible = false;
    minigameEl.classList.add('hidden');
    btn.textContent = '🎣 ЗАБРОСИТЬ';
    btn.style.background = '#0984e3';
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
