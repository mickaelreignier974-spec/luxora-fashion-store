const products = [
  {id:'dior-b30-white',name:'Dior B30 blanche',brand:'Dior',category:'Chaussures',price:130,image:'dior-b30-blanche.webp',sizes:'37 à 45'},
  {id:'dior-b30-black',name:'Dior B30 noire',brand:'Dior',category:'Chaussures',price:130,image:'dior-b30-noir.webp',sizes:'37 à 45'},
  {id:'on-cloud-cloudtilt',name:'On Cloud Cloudtilt',brand:'On',category:'Chaussures',price:130,image:'on-cloud-cloudtilt.webp',sizes:'37 à 45'},
  {id:'asics-gel-nyc-pink',name:'Asics Gel NYC rose',brand:'Asics',category:'Chaussures',price:130,image:'asics-gel-nyc-rose.webp',sizes:'37 à 45'},
  {id:'lv-trainer',name:'LV Trainer bleu & blanc',brand:'Louis Vuitton',category:'Chaussures',price:210,image:'lv-trainer.webp',sizes:'37 à 45'},
  {id:'saucony-omni-9',name:'Omni 9 bleu turquoise',brand:'Saucony',category:'Chaussures',price:120,image:'saucony-omni-9.webp',sizes:'37 à 45'},
  {id:'nike-tn-black',name:'TN noire',brand:'Nike',category:'Chaussures',price:120,image:'nike-tn-noir.webp',sizes:'37 à 45'},
  {id:'nike-tn-white',name:'TN blanche',brand:'Nike',category:'Chaussures',price:120,image:'nike-tn-blanche.webp',sizes:'37 à 45'},
  {id:'dior-b22-black',name:'Dior B22 noire',brand:'Dior',category:'Chaussures',price:130,image:'dior-b22-noir.webp',sizes:'37 à 45'},
  {id:'prada-americas-cup',name:'America’s Cup cuir verni',brand:'Prada',category:'Chaussures',price:250,image:'prada-americas-cup.webp',sizes:'37 à 45'},
  {id:'gucci-platform-mules',name:'Mules à plateforme',brand:'Gucci',category:'Chaussures',price:210,image:'gucci-mules.webp',sizes:'37 à 45',audience:'Femme'},

  {id:'hermes-towels',name:'Serviettes de bain orange',brand:'Hermès',category:'Textile',price:70,image:'hermes-towels.webp'},
  {id:'gucci-towels',name:'Serviettes de bain grises',brand:'Gucci',category:'Textile',price:70,image:'gucci-towels.webp'},
  {id:'ralph-lauren-pull',name:'Pull col zippé noir',brand:'Polo Ralph Lauren',category:'Textile',price:65.99,image:'ralph-lauren-pull.webp',sizes:'S, M, L, XL',audience:'Homme'},
  {id:'lv-beanie',name:'Bonnet gris',brand:'Louis Vuitton',category:'Textile',price:45,image:'lv-beanie.webp'},

  {id:'portugal-shirt',name:'Maillot du Portugal',brand:'Portugal',category:'Maillots',price:40,image:'portugal-shirt.webp',sizes:'S à XXL'},
  {id:'mexico-shirt',name:'Maillot du Mexique',brand:'Mexique',category:'Maillots',price:40,image:'mexico-shirt.webp',sizes:'S à XXL'},
  {id:'france-shirt',name:'Maillot de France',brand:'France',category:'Maillots',price:40,image:'france-shirt.webp',sizes:'S à XXL'},
  {id:'morocco-shirt',name:'Maillot du Maroc',brand:'Maroc',category:'Maillots',price:40,image:'morocco-shirt.webp',sizes:'S à XXL'},
  {id:'argentina-shirt',name:'Maillot d’Argentine',brand:'Argentine',category:'Maillots',price:40,image:'argentina-shirt.webp',sizes:'S à XXL'},
  {id:'bayern-shirt',name:'Maillot du Bayern Munich',brand:'Bayern Munich',category:'Maillots',price:40,image:'bayern-shirt.webp',sizes:'S à XXL'},

  {id:'fendi-cap',name:'Casquette lunettes intégrées',brand:'Fendi',category:'Casquettes',price:240,image:'fendi-cap.webp'},
  {id:'gshock-watch',name:'G-Shock transparente',brand:'Casio',category:'Montres',price:95.99,image:'gshock.webp'}
];

const $ = selector => document.querySelector(selector);
const imagePath = filename => `/${filename}`;

let activeCategory = 'all';
let activeBrand = 'all';
let cart = [];

const homeProducts = [
  'dior-b30-white',
  'dior-b30-black',
  'dior-b22-black'
];

const euro = amount =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR'
  }).format(amount);

// AFFICHAGE DES PRODUITS
function render() {
  const categoryOrder = [
    'Chaussures',
    'Textile',
    'Maillots',
    'Casquettes',
    'Montres'
  ];

  let list;

  // ACCUEIL : UNIQUEMENT LES TROIS DIOR
  if (activeCategory === 'all') {
    list = products.filter(product =>
      homeProducts.includes(product.id)
    );
  } else {
    // LES CATÉGORIES AFFICHENT LE CATALOGUE COMPLET
    list = products.filter(product =>
      product.category === activeCategory &&
      (activeBrand === 'all' || product.brand === activeBrand)
    );
  }

  list.sort((a, b) =>
    categoryOrder.indexOf(a.category) -
      categoryOrder.indexOf(b.category) ||
    a.brand.localeCompare(b.brand, 'fr') ||
    a.name.localeCompare(b.name, 'fr')
  );

  $('#productGrid').innerHTML = list.map(product => `
    <article class="product-card" data-id="${product.id}">
      <div class="product-image">
        <span class="product-category">${product.category}</span>
        <img
          src="${imagePath(product.image)}"
          alt="${product.name}"
          loading="lazy"
        >
      </div>

      <div class="product-info">
        <div class="product-brand">${product.brand}</div>
        <h3 class="product-name">${product.name}</h3>

        <div class="product-bottom">
          <span class="product-price">${euro(product.price)}</span>
          <span class="view-link">VOIR ↗</span>
        </div>
      </div>
    </article>
  `).join('');

  $('#productCount').textContent =
    `${list.length} article${list.length > 1 ? 's' : ''}`;

  $('#catalogTitle').textContent =
    activeCategory === 'all'
      ? 'La sélection Dior'
      : activeCategory;

  $('#catalogEyebrow').textContent =
    activeCategory === 'all'
      ? 'LA SÉLECTION LUXORA'
      : `UNIVERS ${activeCategory.toUpperCase()}`;

  document.querySelectorAll('.nav-link').forEach(button => {
    button.classList.toggle(
      'active',
      button.dataset.category === activeCategory
    );
  });

  $('#productGrid').querySelectorAll('.product-card').forEach(card => {
    card.addEventListener('click', () => {
      openProduct(card.dataset.id);
    });
  });

  renderBrandChips();
}

// FILTRES PAR MARQUE
function renderBrandChips() {
  const brands = [
    ...new Set(
      products
        .filter(product =>
          activeCategory !== 'all' &&
          product.category === activeCategory
        )
        .map(product => product.brand)
    )
  ];

  $('#brandFilter').innerHTML =
    '<option value="all">Toutes les marques</option>' +
    brands.map(brand =>
      `<option value="${brand}">${brand}</option>`
    ).join('');

  if (!brands.includes(activeBrand)) {
    activeBrand = 'all';
  }

  $('#brandFilter').value = activeBrand;

  $('#brandChips').innerHTML =
    activeCategory === 'all'
      ? ''
      : ['all', ...brands].map(brand => `
          <button
            class="brand-chip ${brand === activeBrand ? 'active' : ''}"
            data-brand="${brand}"
          >
            ${brand === 'all' ? 'Toutes les marques' : brand}
          </button>
        `).join('');

  $('#brandChips').querySelectorAll('button').forEach(button => {
    button.onclick = () => {
      activeBrand = button.dataset.brand;
      render();
    };
  });
}

// NAVIGATION DES CATÉGORIES
function chooseCategory(category) {
  activeCategory = category;
  activeBrand = 'all';

  render();

  $('#catalog').scrollIntoView({
    behavior: 'smooth'
  });

  $('#mainNav').classList.remove('open');
}

document.querySelectorAll('[data-category]').forEach(button => {
  button.addEventListener('click', () => {
    chooseCategory(button.dataset.category);
  });
});

$('#brandFilter').addEventListener('change', event => {
  activeBrand = event.target.value;
  render();
});

$('#discover').onclick = () => {
  $('#catalog').scrollIntoView({
    behavior: 'smooth'
  });
};

$('#mobileMenu').onclick = () => {
  $('#mainNav').classList.toggle('open');
};

// FICHE PRODUIT
function openProduct(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;

  let sizeOptions = [];

  if (product.sizes === '37 à 45') {
    sizeOptions = Array.from(
      { length: 9 },
      (_, index) => 37 + index
    );
  } else if (product.sizes === 'S à XXL') {
    sizeOptions = ['S', 'M', 'L', 'XL', 'XXL'];
  } else if (product.sizes) {
    sizeOptions = product.sizes
      .split(',')
      .map(size => size.trim());
  }

  $('#modalContent').innerHTML = `
    <div class="modal-product">

      <img
        src="${imagePath(product.image)}"
        alt="${product.name}"
      >

      <div>
        <p class="eyebrow">
          ${product.brand} · ${product.category}
        </p>

        <h2>${product.name}</h2>

        <p>
          ${product.audience ? `Collection : ${product.audience}. ` : ''}
          ${product.sizes ? `Tailles indiquées : ${product.sizes}.` : ''}
        </p>

        <div class="modal-price">${euro(product.price)}</div>

        ${sizeOptions.length ? `
          <label class="size-label" for="sizeSelect">
            CHOISIR UNE TAILLE
          </label>

          <select id="sizeSelect" class="size-select">
            <option value="">Sélectionner</option>
            ${sizeOptions.map(size =>
              `<option value="${size}">${size}</option>`
            ).join('')}
          </select>
        ` : ''}

        <button class="add-button" id="addToCart">
          AJOUTER AU PANIER
        </button>
      </div>
    </div>
  `;

  $('#productModal').classList.add('open');

  $('#addToCart').addEventListener('click', () => {
    const size = $('#sizeSelect')?.value || '';

    if (sizeOptions.length && !size) {
      toast('Choisis une taille avant de continuer.');
      return;
    }

    const existing = cart.find(item =>
      item.id === id && item.size === size
    );

    if (existing) {
      existing.quantity++;
    } else {
      cart.push({
        id,
        size,
        quantity: 1
      });
    }

    updateCart();
    $('#productModal').classList.remove('open');
    toast('Article ajouté au panier');
  });
}

$('#closeModal').onclick = () => {
  $('#productModal').classList.remove('open');
};

$('#productModal').onclick = event => {
  if (event.target.id === 'productModal') {
    $('#productModal').classList.remove('open');
  }
};

// PANIER
function updateCart() {
  const count = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const total = cart.reduce((sum, item) => {
    const product = products.find(p => p.id === item.id);
    return sum + product.price * item.quantity;
  }, 0);

  $('#cartCount').textContent = count;
  $('#drawerCount').textContent = `(${count})`;
  $('#cartTotal').textContent = euro(total);

  $('#cartItems').innerHTML = cart.length
    ? cart.map(item => {
        const product = products.find(p => p.id === item.id);

        return `
          <div class="cart-row">

            <img
              src="${imagePath(product.image)}"
              alt="${product.name}"
            >

            <div>
              <small>${product.brand}</small>
              <strong>${product.name}</strong>

              <small>
                ${item.size ? `Taille : ${item.size} · ` : ''}
                ${euro(product.price)}
              </small>

              <div class="qty-controls">
                <button data-dec="${item.id}" data-size="${item.size}">−</button>
                <span>${item.quantity}</span>
                <button data-inc="${item.id}" data-size="${item.size}">+</button>
              </div>
            </div>

            <button
              class="remove"
              data-remove="${item.id}"
              data-size="${item.size}"
            >
              RETIRER
            </button>

          </div>
        `;
      }).join('')
    : '<p class="empty-cart">Votre panier est encore vide.</p>';

  $('#cartItems').querySelectorAll('[data-inc]').forEach(button => {
    button.onclick = () =>
      changeQty(button.dataset.inc, button.dataset.size, 1);
  });

  $('#cartItems').querySelectorAll('[data-dec]').forEach(button => {
    button.onclick = () =>
      changeQty(button.dataset.dec, button.dataset.size, -1);
  });

  $('#cartItems').querySelectorAll('[data-remove]').forEach(button => {
    button.onclick = () => {
      cart = cart.filter(item =>
        !(item.id === button.dataset.remove &&
          item.size === button.dataset.size)
      );

      updateCart();
    };
  });
}

function changeQty(id, size, difference) {
  const item = cart.find(entry =>
    entry.id === id && entry.size === size
  );

  if (!item) return;

  item.quantity += difference;

  if (item.quantity < 1) {
    cart = cart.filter(entry => entry !== item);
  }

  updateCart();
}

function showCart() {
  updateCart();

  $('#overlay').classList.add('open');
  $('#cartDrawer').classList.add('open');
  $('#cartDrawer').setAttribute('aria-hidden', 'false');
}

function hideCart() {
  $('#overlay').classList.remove('open');
  $('#cartDrawer').classList.remove('open');
  $('#cartDrawer').setAttribute('aria-hidden', 'true');
}

$('#openCart').onclick = showCart;
$('#closeCart').onclick = hideCart;
$('#overlay').onclick = hideCart;

// PAIEMENT
$('#checkout').onclick = async () => {
  if (!cart.length) {
    toast('Ton panier est vide.');
    return;
  }

  try {
    const response = await fetch('/api/create-checkout-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        items: cart
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || 'Paiement indisponible'
      );
    }

    if (data.url) {
      window.location.href = data.url;
    }
  } catch (error) {
    toast(error.message);
  }
};

// NOTIFICATIONS
function toast(message) {
  const element = $('#toast');

  element.textContent = message;
  element.classList.add('show');

  clearTimeout(window.toastTimer);

  window.toastTimer = setTimeout(() => {
    element.classList.remove('show');
  }, 3500);
}

// INITIALISATION
$('#year').textContent = new Date().getFullYear();

const params = new URLSearchParams(window.location.search);

if (params.get('payment') === 'success') {
  toast('Merci ! Paiement confirmé par Stripe.');
}

if (params.get('payment') === 'cancelled') {
  toast('Paiement annulé. Ton panier est conservé.');
}

render();
updateCart();

updateCart();
