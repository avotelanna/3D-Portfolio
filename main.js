
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.getElementById('modelViewer');

if (!container) {
    console.error('Не найден контейнер modelViewer');
} else {
    // Сцена
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);

    // Камера
    const camera = new THREE.PerspectiveCamera(
        45,
        container.clientWidth / container.clientHeight,
        0.1,
        1000
    );
    camera.position.set(5, 4, 7);

    // Отображение
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    // Освещение
    const ambientLight = new THREE.HemisphereLight(
        0xc9e8c0,
        0x24251d,
        2
    );
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 3);
    mainLight.position.set(5, 10, 5);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.set(2048, 2048);
    mainLight.shadow.camera.left = -8;
    mainLight.shadow.camera.right = 8;
    mainLight.shadow.camera.top = 8;
    mainLight.shadow.camera.bottom = -8;
    mainLight.shadow.bias = -0.001;
    scene.add(mainLight);

    const rimLight = new THREE.PointLight(0x8cff50, 30, 15);
    rimLight.position.set(-4, 4, -3);
    scene.add(rimLight);

    // Сетка
    const grid = new THREE.GridHelper(
        10,
        20,
        0x8cff50,
        0x383838
    );
    grid.position.y = 0;
    scene.add(grid);

    // Управление мышкой
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.7;
    controls.target.set(0, 2, 0);

    // Загрузка модели
    const loader = new GLTFLoader();

    loader.load(
        './models/mystical_tree.glb',

        function (gltf) {
            const model = gltf.scene;
            scene.add(model);

            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const maxDimension = Math.max(size.x, size.y, size.z);

            if (maxDimension > 0) {
                model.scale.setScalar(4 / maxDimension);
            }

            // Ставим основание на сетку
            const newBox = new THREE.Box3().setFromObject(model);
            model.position.y -= newBox.min.y;

            // Тени
            model.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });

            camera.position.set(5, 4, 7);
            controls.target.set(0, 2, 0);
            controls.update();

            console.log('Дерево успешно загружено!');
        },

        undefined,

        function (error) {
            console.error('Ошибка загрузки модели:', error);
        }
    );

    // Изменение размеров окна
    window.addEventListener('resize', () => {
        const width = container.clientWidth;
        const height = container.clientHeight;

        if (width === 0 || height === 0) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
    });

    // Анимация
    function animate() {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
    }

    animate();
}

// Фильтрация проектов
const filterButtons = document.querySelectorAll('.filter-button');
const projectCards = document.querySelectorAll('.project-card');

filterButtons.forEach(button => {
    button.addEventListener('click', () => {
        // Убираем активное состояние у всех кнопок
        filterButtons.forEach(item => {
            item.classList.remove('active');
        });

        // Выделяем выбранную кнопку
        button.classList.add('active');

        // Получаем выбранную категорию
        const filter = button.dataset.filter;

        // Показываем нужные карточки
        projectCards.forEach(card => {
            if (filter === 'all' || card.dataset.category === filter) {
                card.classList.remove('hidden');
            } else {
                card.classList.add('hidden');
            }
        });
    });
});


// ===================================
// ВСПЛЫВАЮЩЕЕ ОКНО С 3D-МОДЕЛЬЮ
// ===================================


// ===================================
// ВСПЛЫВАЮЩЕЕ ОКНО С 3D-МОДЕЛЯМИ
// ===================================

const projectModal = document.getElementById('projectModal');
const modalClose = document.getElementById('modalClose');
const modalViewer = document.getElementById('modalViewer');

let modalRenderer;
let modalScene;
let modalCamera;
let modalControls;
let modalAnimationId;

// Названия и файлы проектов

const projectModels = {
    'Mystical Tree': {
        file: './models/mystical_tree.glb',
        description: 'Мистическое дерево — 3D-модель фантастического объекта.'
    },
    "Baba Yaga's Hut": {
        file: './models/baba_yaga.glb',
        description: 'Избушка Бабы-яги — сказочная локация, созданная в Blender.'
    },
    'Ancient City': {
        file: './models/city.glb',
        description: 'Городская локация с архитектурными объектами и окружением.'
    },
    'Slavic Gods': {
        file: './models/idols.glb',
        description: 'Идолы славянских богов, вдохновлённые славянской мифологией.'
    }
};

// Открытие проекта
projectCards.forEach(card => {
    card.addEventListener('click', () => {
        const titleElement = card.querySelector('h3');
        const title = titleElement?.textContent.trim();

        const project = projectModels[title];

        if (!project) {
            console.error('Не найдена модель проекта:', title);
            return;
        }

        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalDescription').textContent =
            project.description;

        projectModal.classList.add('active');

        initModalViewer(project.file);
    });
});

// Создание 3D-просмотрщика
function initModalViewer(modelPath) {

    // Очищаем предыдущую сцену
    if (modalAnimationId) {
        cancelAnimationFrame(modalAnimationId);
    }

    if (modalControls) {
        modalControls.dispose();
        modalControls = null;
    }

    if (modalRenderer) {
        modalRenderer.dispose();
        modalRenderer.domElement.remove();
        modalRenderer = null;
    }

    modalViewer.innerHTML = '';

    // Создаём сцену
    modalScene = new THREE.Scene();
    modalScene.background = new THREE.Color(0x050505);

    // Камера
    modalCamera = new THREE.PerspectiveCamera(
        45,
        modalViewer.clientWidth / modalViewer.clientHeight,
        0.1,
        1000
    );

    modalCamera.position.set(5, 4, 7);

    // Рендерер
    modalRenderer = new THREE.WebGLRenderer({ antialias: true });

    modalRenderer.setSize(
        modalViewer.clientWidth,
        modalViewer.clientHeight
    );

    modalRenderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );

    modalRenderer.toneMapping = THREE.ACESFilmicToneMapping;

    modalViewer.appendChild(modalRenderer.domElement);

    // Освещение
    modalScene.add(
        new THREE.HemisphereLight(0xffffff, 0x333333, 2)
    );

    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(5, 8, 5);
    modalScene.add(light);

    const greenLight = new THREE.PointLight(0xc6ff00, 30, 20);
    greenLight.position.set(-3, 3, 2);
    modalScene.add(greenLight);

    // Управление моделью
    modalControls = new OrbitControls(
        modalCamera,
        modalRenderer.domElement
    );

    modalControls.enableDamping = true;
    modalControls.dampingFactor = 0.05;
    modalControls.autoRotate = true;
    modalControls.autoRotateSpeed = 1;

    // Загрузка выбранной модели
    const loader = new GLTFLoader();

    loader.load(
        modelPath,

        (gltf) => {
            const model = gltf.scene;

            // Определяем размеры модели
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());

            const maxSize = Math.max(size.x, size.y, size.z);

            // Подгоняем модель под окно
            const scale = 4 / maxSize;
            model.scale.setScalar(scale);

            // Центрируем модель
            model.position.sub(center.multiplyScalar(scale));

            modalScene.add(model);

            // Настраиваем камеру под размеры модели
            modalCamera.position.set(5, 4, 7);
            modalControls.target.set(0, 0, 0);
            modalControls.update();
        },

        undefined,

        (error) => {
            console.error('Ошибка загрузки модели:', error);

            modalViewer.innerHTML =
                '<p style="color:#ff7777;text-align:center;padding-top:200px;">Не удалось загрузить 3D-модель</p>';
        }
    );

    // Анимация
    function animateModal() {
        modalAnimationId = requestAnimationFrame(animateModal);

        modalControls.update();
        modalRenderer.render(modalScene, modalCamera);
    }

    animateModal();
}

// Закрытие окна
function closeModal() {
    projectModal.classList.remove('active');

    if (modalAnimationId) {
        cancelAnimationFrame(modalAnimationId);
        modalAnimationId = null;
    }

    if (modalControls) {
        modalControls.dispose();
        modalControls = null;
    }

    if (modalRenderer) {
        modalRenderer.dispose();
        modalRenderer.domElement.remove();
        modalRenderer = null;
    }

    modalViewer.innerHTML = '';
}

modalClose.addEventListener('click', closeModal);

projectModal.addEventListener('click', (event) => {
    if (event.target === projectModal) {
        closeModal();
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        closeModal();
    }
});


// ===================================
// ПЕРЕКЛЮЧЕНИЕ СВЕТЛОЙ И ТЁМНОЙ ТЕМЫ
// ===================================

const themeToggle = document.getElementById('themeToggle');

// Загружаем сохранённую тему
const savedTheme = localStorage.getItem('portfolio-theme') || 'dark';

document.documentElement.setAttribute('data-theme', savedTheme);

// Обновляем надпись на кнопке
function updateThemeButton() {
    if (savedTheme === 'light') {
        themeToggle.textContent = 'DARK MODE';
    } else {
        themeToggle.textContent = 'LIGHT MODE';
    }
}

// Первоначальная настройка кнопки
updateThemeButton();

// Переключение темы
themeToggle.addEventListener('click', () => {
    const currentTheme =
        document.documentElement.getAttribute('data-theme');

    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', newTheme);

    localStorage.setItem('portfolio-theme', newTheme);

    themeToggle.textContent =
        newTheme === 'light' ? 'DARK MODE' : 'LIGHT MODE';
});
// ===================================
// МОБИЛЬНОЕ МЕНЮ
// ===================================

const menuButton = document.getElementById('menuButton');
const navigation = document.getElementById('navigation');

menuButton.addEventListener('click', () => {
    navigation.classList.toggle('open');

    const isOpen = navigation.classList.contains('open');
    menuButton.setAttribute('aria-expanded', isOpen);
});

// Закрываем меню после выбора раздела
navigation.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
        navigation.classList.remove('open');
        menuButton.setAttribute('aria-expanded', 'false');
    });
});