from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from PIL import Image

from LittleLemonAPI.models import Cart, Category, MenuItem, OrderItem

DEFAULT_SOURCE_IMAGES_DIR = Path(
    '/home/sanjana-rajapaksha/Desktop/other/api final assignment/menu-image/new/little-lemon-menu-images'
)

CATEGORIES_DATA = [
    {'slug': 'rice-biryani', 'title': 'Rice & Biryani'},
    {'slug': 'rice-curry', 'title': 'Rice & Curry'},
    {'slug': 'kottu', 'title': 'Kottu'},
    {'slug': 'noodles-pasta', 'title': 'Noodles & Pasta'},
    {'slug': 'short-eats', 'title': 'Short Eats'},
    {'slug': 'burgers-sandwiches', 'title': 'Burgers & Sandwiches'},
    {'slug': 'desserts', 'title': 'Desserts'},
    {'slug': 'beverages', 'title': 'Beverages'},
]

MENU_ITEMS_DATA = [
    # Category 1: Rice & Biryani
    {
        'category_slug': 'rice-biryani',
        'slug': 'chicken-biryani',
        'title': 'Chicken Biryani',
        'price': Decimal('1250.00'),
        'image': 'chicken-biryani.jpg',
        'featured': True,
        'dietary_tag': 'Contains Meat',
        'prep_time': 30,
        'portion': 'Regular (1 person)',
        'short_description': 'Fragrant basmati rice layered with spiced chicken, caramelized onions, and boiled egg.',
        'description': 'Aromatic Sri Lankan-style chicken biryani cooked with long-grain basmati rice, roasted whole spices, tender spiced chicken, crispy fried onions, mint, and served with a boiled egg and tangy raita.',
        'image_alt': 'Plate of Sri Lankan Chicken Biryani with boiled egg and garnishes',
    },
    {
        'category_slug': 'rice-biryani',
        'slug': 'beef-biryani',
        'title': 'Beef Biryani',
        'price': Decimal('1450.00'),
        'image': 'beef-biryani.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 35,
        'portion': 'Regular (1 person)',
        'short_description': 'Slow-braised spiced beef layered with saffron-infused basmati rice and fried shallots.',
        'description': 'Rich, slow-cooked spiced beef simmered in warm cardamom, cinnamon, and clove masala, layered with fragrant basmati rice, golden fried shallots, and fresh herbs.',
        'image_alt': 'Plate of spiced Beef Biryani garnished with herbs and fried onions',
    },
    {
        'category_slug': 'rice-biryani',
        'slug': 'mutton-biryani',
        'title': 'Mutton Biryani',
        'price': Decimal('1650.00'),
        'image': 'mutton-biryani.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 35,
        'portion': 'Regular (1 person)',
        'short_description': 'Tender slow-cooked mutton infused with aromatic spices and saffron basmati rice.',
        'description': 'Traditional celebratory mutton biryani featuring tender bone-in mutton braised in roasted Sri Lankan spices, layered with fluffy basmati rice, cashews, and caramelized onions.',
        'image_alt': 'Bowl of rich Mutton Biryani topped with fried onions and herbs',
    },
    {
        'category_slug': 'rice-biryani',
        'slug': 'chicken-nasi-goreng',
        'title': 'Chicken Nasi Goreng',
        'price': Decimal('1350.00'),
        'image': 'chicken-nasi-goreng.jpg',
        'featured': False,
        'dietary_tag': 'Spicy',
        'prep_time': 25,
        'portion': 'Regular (1 person)',
        'short_description': 'Wok-tossed spicy fried rice with tender chicken, chili paste, and a fried egg.',
        'description': 'Savory Indonesian-inspired Sri Lankan favorite: smoky wok-fried rice tossed with seasoned chicken, sweet soy, chili sambol, crisp vegetables, and topped with a sunny-side-up fried egg.',
        'image_alt': 'Chicken Nasi Goreng topped with a fried egg and chili garnish',
    },
    {
        'category_slug': 'rice-biryani',
        'slug': 'seafood-nasi-goreng',
        'title': 'Seafood Nasi Goreng',
        'price': Decimal('1550.00'),
        'image': 'seafood-nasi-goreng.jpg',
        'featured': False,
        'dietary_tag': 'Contains Seafood',
        'prep_time': 25,
        'portion': 'Regular (1 person)',
        'short_description': 'Spicy wok-fried rice loaded with prawns, cuttlefish, chili paste, and fried egg.',
        'description': 'Aromatic nasi goreng wok-tossed with juicy prawns, tender cuttlefish, caramelized sweet soy, roasted chili paste, crisp scallions, and topped with a golden fried egg.',
        'image_alt': 'Seafood Nasi Goreng with prawns, cuttlefish, and a fried egg',
    },
    {
        'category_slug': 'rice-biryani',
        'slug': 'chicken-fried-rice',
        'title': 'Chicken Fried Rice',
        'price': Decimal('1100.00'),
        'image': 'chicken-fried-rice.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 20,
        'portion': 'Regular (1 person)',
        'short_description': 'Classic wok-fried basmati rice with diced chicken, scrambled egg, carrots, and leeks.',
        'description': 'Fluffy Sri Lankan-style chicken fried rice stir-fried over high heat with tender seasoned chicken, farm-fresh egg, finely julienned carrots, leeks, garlic, and light soy sauce.',
        'image_alt': 'Plate of Sri Lankan Chicken Fried Rice with vegetables',
    },
    {
        'category_slug': 'rice-biryani',
        'slug': 'seafood-fried-rice',
        'title': 'Seafood Fried Rice',
        'price': Decimal('1350.00'),
        'image': 'seafood-fried-rice.jpg',
        'featured': False,
        'dietary_tag': 'Contains Seafood',
        'prep_time': 20,
        'portion': 'Regular (1 person)',
        'short_description': 'Fragrant fried rice stir-fried with prawns, cuttlefish, fish, and crisp spring onions.',
        'description': 'Generous serving of wok-tossed basmati rice packed with fresh prawns, cuttlefish, flaky white fish, scrambled egg, leeks, and savory garlic-soy seasoning.',
        'image_alt': 'Plate of Seafood Fried Rice with prawns and spring onions',
    },
    {
        'category_slug': 'rice-biryani',
        'slug': 'mixed-fried-rice',
        'title': 'Mixed Fried Rice',
        'price': Decimal('1450.00'),
        'image': 'mixed-fried-rice.jpg',
        'featured': False,
        'dietary_tag': 'Contains Seafood',
        'prep_time': 25,
        'portion': 'Regular (1 person)',
        'short_description': 'Hearty fried rice combining chicken, prawns, cuttlefish, egg, and crisp vegetables.',
        'description': 'Our signature loaded mixed fried rice tossed over high flame with seasoned chicken, succulent prawns, cuttlefish, egg, carrots, leeks, and aromatic pepper seasoning.',
        'image_alt': 'Plate of Mixed Fried Rice with chicken, seafood, and vegetables',
    },

    # Category 2: Rice & Curry
    {
        'category_slug': 'rice-curry',
        'slug': 'chicken-rice-curry',
        'title': 'Chicken Rice & Curry',
        'price': Decimal('950.00'),
        'image': 'chicken-rice-curry.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 20,
        'portion': 'Full Plate',
        'short_description': 'Steamed rice served with authentic Sri Lankan chicken curry, dhal, and seasonal accompaniments.',
        'description': 'Traditional Sri Lankan rice and curry meal featuring slow-simmered roasted chicken curry, creamy red lentil dhal, tempered vegetables, pol sambol, and crispy papadam.',
        'image_alt': 'Sri Lankan Chicken Rice and Curry platter with accompaniments',
    },
    {
        'category_slug': 'rice-curry',
        'slug': 'fish-rice-curry',
        'title': 'Fish Rice & Curry',
        'price': Decimal('900.00'),
        'image': 'fish-rice-curry.jpg',
        'featured': False,
        'dietary_tag': 'Contains Seafood',
        'prep_time': 20,
        'portion': 'Full Plate',
        'short_description': 'Steamed rice paired with tangy spiced Sri Lankan fish curry, dhal, and vegetable curries.',
        'description': 'Classic coastal-style Sri Lankan rice and curry served with richly spiced fish curry, fragrant coconut dhal, fresh mallung, pol sambol, and crispy papadam.',
        'image_alt': 'Sri Lankan Fish Rice and Curry platter with traditional sides',
    },
    {
        'category_slug': 'rice-curry',
        'slug': 'vegetable-rice-curry',
        'title': 'Vegetable Rice & Curry',
        'price': Decimal('650.00'),
        'image': 'vegetable-rice-curry.jpg',
        'featured': False,
        'dietary_tag': 'Vegetarian',
        'prep_time': 15,
        'portion': 'Full Plate',
        'short_description': 'Wholesome steamed rice served with creamy dhal, three seasonal vegetable curries, and sambol.',
        'description': 'Comforting home-style Sri Lankan vegetarian meal featuring steamed rice accompanied by spiced coconut dhal, three fresh seasonal vegetable curries, pol sambol, and crispy papadam.',
        'image_alt': 'Sri Lankan Vegetable Rice and Curry platter with assorted curries',
    },
    {
        'category_slug': 'rice-curry',
        'slug': 'yellow-rice-chicken',
        'title': 'Sri Lankan Yellow Rice with Chicken',
        'price': Decimal('1150.00'),
        'image': 'yellow-rice-chicken.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 25,
        'portion': 'Full Plate',
        'short_description': 'Turmeric and coconut-milk yellow rice served with rich chicken curry, seeni sambol, and cashew curry.',
        'description': 'Festive Sri Lankan kahabath (turmeric coconut rice) infused with pandan and curry leaves, served alongside spiced chicken curry, caramelized seeni sambol, boiled egg, and crispy papadam.',
        'image_alt': 'Sri Lankan Yellow Rice served with chicken curry and accompaniments',
    },

    # Category 3: Kottu
    {
        'category_slug': 'kottu',
        'slug': 'vegetable-kottu',
        'title': 'Vegetable Kottu',
        'price': Decimal('750.00'),
        'image': 'vegetable-kottu.jpg',
        'featured': False,
        'dietary_tag': 'Vegetarian',
        'prep_time': 15,
        'portion': 'Regular',
        'short_description': 'Chopped godamba roti stir-fried on a hot griddle with crisp carrots, leeks, cabbage, and curry gravy.',
        'description': 'Iconic Sri Lankan street food prepared fresh on a sizzling iron griddle: shredded flaky godamba roti tossed with crunchy seasonal vegetables, aromatic curry leaves, and rich spiced gravy.',
        'image_alt': 'Plate of Vegetable Kottu with carrots, leeks, and curry leaves',
    },
    {
        'category_slug': 'kottu',
        'slug': 'egg-kottu',
        'title': 'Egg Kottu',
        'price': Decimal('850.00'),
        'image': 'egg-kottu.jpg',
        'featured': False,
        'dietary_tag': 'Spicy',
        'prep_time': 15,
        'portion': 'Regular',
        'short_description': 'Griddle-chopped godamba roti tossed with scrambled eggs, onions, leeks, and spicy curry sauce.',
        'description': 'Hearty Sri Lankan egg kottu made to order by chopping flaky roti together with farm-fresh eggs, sautéed onions, carrots, leeks, green chilies, and fragrant spiced curry gravy.',
        'image_alt': 'Plate of Sri Lankan Egg Kottu garnished with spring onions',
    },
    {
        'category_slug': 'kottu',
        'slug': 'chicken-kottu',
        'title': 'Chicken Kottu',
        'price': Decimal('1050.00'),
        'image': 'chicken-kottu.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 20,
        'portion': 'Regular',
        'short_description': 'Chopped godamba roti sizzling with spiced roast chicken, eggs, vegetables, and rich curry gravy.',
        'description': 'Sri Lanka’s beloved comfort dish: finely chopped godamba roti stir-fried on a hot iron plate with juicy spiced chicken pieces, scrambled egg, carrots, leeks, and roasted curry gravy.',
        'image_alt': 'Plate of Sri Lankan Chicken Kottu with curry gravy',
    },
    {
        'category_slug': 'kottu',
        'slug': 'beef-kottu',
        'title': 'Beef Kottu',
        'price': Decimal('1250.00'),
        'image': 'beef-kottu.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 20,
        'portion': 'Regular',
        'short_description': 'Sizzling griddle-chopped roti loaded with tender peppered beef curry, eggs, and vegetables.',
        'description': 'Bold and savory beef kottu prepared with flaky chopped godamba roti, slow-cooked black pepper beef curry, eggs, crisp vegetables, and aromatic Sri Lankan curry leaves.',
        'image_alt': 'Plate of spiced Beef Kottu with tender beef and vegetables',
    },
    {
        'category_slug': 'kottu',
        'slug': 'chicken-cheese-kottu',
        'title': 'Chicken Cheese Kottu',
        'price': Decimal('1350.00'),
        'image': 'chicken-cheese-kottu.jpg',
        'featured': True,
        'dietary_tag': 'Contains Dairy',
        'prep_time': 20,
        'portion': 'Regular',
        'short_description': 'Creamy, indulgent chicken kottu folded with melted cheese, spiced chicken, and rich curry gravy.',
        'description': 'Our bestselling creamy chicken cheese kottu: hot griddle-chopped godamba roti tossed with tender spiced chicken, crisp vegetables, fragrant curry gravy, and generous melted cheese.',
        'image_alt': 'Creamy Chicken Cheese Kottu served hot with melted cheese',
    },
    {
        'category_slug': 'kottu',
        'slug': 'seafood-kottu',
        'title': 'Seafood Kottu',
        'price': Decimal('1450.00'),
        'image': 'seafood-kottu.jpg',
        'featured': False,
        'dietary_tag': 'Contains Seafood',
        'prep_time': 20,
        'portion': 'Regular',
        'short_description': 'Chopped godamba roti stir-fried with prawns, cuttlefish, fish, eggs, and spiced gravy.',
        'description': 'Flavor-packed seafood kottu featuring flaky chopped roti tossed over high heat with juicy prawns, tender cuttlefish, spiced fish, vegetables, and rich curry sauce.',
        'image_alt': 'Plate of Seafood Kottu with prawns and cuttlefish',
    },

    # Category 4: Noodles & Pasta
    {
        'category_slug': 'noodles-pasta',
        'slug': 'chicken-chow-mein',
        'title': 'Chicken Chow Mein',
        'price': Decimal('1100.00'),
        'image': 'chicken-chow-mein.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 20,
        'portion': 'Regular',
        'short_description': 'Wok-tossed egg noodles with sliced chicken, crisp vegetables, and savory soy-garlic sauce.',
        'description': 'Golden egg noodles stir-fried in a hot wok with tender strips of marinated chicken, crunchy cabbage, carrots, bell peppers, spring onions, and a smoky soy-garlic glaze.',
        'image_alt': 'Bowl of Chicken Chow Mein noodles with vegetables',
    },
    {
        'category_slug': 'noodles-pasta',
        'slug': 'seafood-chow-mein',
        'title': 'Seafood Chow Mein',
        'price': Decimal('1350.00'),
        'image': 'seafood-chow-mein.jpg',
        'featured': False,
        'dietary_tag': 'Contains Seafood',
        'prep_time': 20,
        'portion': 'Regular',
        'short_description': 'Stir-fried noodles tossed with succulent prawns, cuttlefish, crisp greens, and garlic sauce.',
        'description': 'Wok-seared egg noodles generously loaded with fresh prawns, cuttlefish, crisp vegetables, ginger, garlic, and light savory oyster-soy sauce.',
        'image_alt': 'Plate of Seafood Chow Mein with prawns and vegetables',
    },
    {
        'category_slug': 'noodles-pasta',
        'slug': 'chicken-alfredo',
        'title': 'Chicken Alfredo Pasta',
        'price': Decimal('1350.00'),
        'image': 'chicken-alfredo.jpg',
        'featured': False,
        'dietary_tag': 'Contains Dairy',
        'prep_time': 20,
        'portion': 'Regular',
        'short_description': 'Al dente pasta coated in velvety garlic-parmesan cream sauce with herb-grilled chicken.',
        'description': 'Comforting pasta tossed in a smooth house-made butter, roasted garlic, and parmesan cream sauce, topped with tender pan-seared chicken breast and cracked black pepper.',
        'image_alt': 'Plate of creamy Chicken Alfredo Pasta garnished with parsley',
    },
    {
        'category_slug': 'noodles-pasta',
        'slug': 'spaghetti-bolognese',
        'title': 'Spaghetti Bolognese',
        'price': Decimal('1450.00'),
        'image': 'spaghetti-bolognese.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 25,
        'portion': 'Regular',
        'short_description': 'Al dente spaghetti topped with slow-simmered savory minced beef and herb tomato ragu.',
        'description': 'Classic spaghetti generously topped with slow-braised minced beef cooked in vine-ripened tomato sauce, garlic, onions, and Italian herbs, finished with grated parmesan.',
        'image_alt': 'Plate of Spaghetti Bolognese topped with meat sauce and herbs',
    },

    # Category 5: Short Eats
    {
        'category_slug': 'short-eats',
        'slug': 'fish-rolls',
        'title': 'Fish Rolls',
        'price': Decimal('350.00'),
        'image': 'fish-rolls.jpg',
        'featured': False,
        'dietary_tag': 'Contains Seafood',
        'prep_time': 10,
        'portion': '2 pieces',
        'short_description': 'Golden breaded Sri Lankan pancake rolls filled with spiced mackerel and potato.',
        'description': 'Crisp, golden-fried Sri Lankan fish rolls made with thin savory crepes wrapped around a flavorful filling of flaked spiced fish, mashed potato, onions, and curry leaves.',
        'image_alt': 'Crispy Sri Lankan Fish Rolls served on a plate',
    },
    {
        'category_slug': 'short-eats',
        'slug': 'fish-cutlets',
        'title': 'Fish Cutlets',
        'price': Decimal('300.00'),
        'image': 'fish-cutlets.jpg',
        'featured': False,
        'dietary_tag': 'Contains Seafood',
        'prep_time': 10,
        'portion': '3 pieces',
        'short_description': 'Bite-sized crispy breaded croquettes of spiced fish, potato, green chili, and lime.',
        'description': 'Traditional Sri Lankan party favorite: crisp golden crumb-coated cutlets packed with savory spiced fish, seasoned potato, caramelized shallots, black pepper, and fresh lime.',
        'image_alt': 'Golden Sri Lankan Fish Cutlets served hot',
    },
    {
        'category_slug': 'short-eats',
        'slug': 'chicken-patties',
        'title': 'Chicken Patties',
        'price': Decimal('350.00'),
        'image': 'chicken-patties.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 10,
        'portion': '2 pieces',
        'short_description': 'Flaky golden half-moon pastries stuffed with savory curried chicken and potato.',
        'description': 'Warm, buttery Sri Lankan short-eat pastries folded around a rich filling of spiced shredded chicken, tender potato, onions, and aromatic curry leaves.',
        'image_alt': 'Flaky golden Chicken Patties served fresh',
    },
    {
        'category_slug': 'short-eats',
        'slug': 'vegetable-samosa',
        'title': 'Vegetable Samosa',
        'price': Decimal('250.00'),
        'image': 'vegetable-samosa.jpg',
        'featured': False,
        'dietary_tag': 'Vegetarian',
        'prep_time': 10,
        'portion': '2 pieces',
        'short_description': 'Crisp triangular pastry pockets stuffed with spiced potatoes, carrots, leeks, and peas.',
        'description': 'Golden, crunchy pastry triangles generously filled with lightly spiced diced potatoes, carrots, green peas, onions, and roasted cumin, served crisp and hot.',
        'image_alt': 'Crispy golden Vegetable Samosas on a serving plate',
    },
    {
        'category_slug': 'short-eats',
        'slug': 'french-fries',
        'title': 'French Fries',
        'price': Decimal('550.00'),
        'image': 'french-fries.jpg',
        'featured': False,
        'dietary_tag': 'Vegetarian',
        'prep_time': 10,
        'portion': 'Regular Basket',
        'short_description': 'Golden, crispy potato fries lightly tossed with sea salt and served with tomato ketchup.',
        'description': 'Thick-cut golden potato fries cooked until crisp outside and fluffy inside, lightly seasoned with fine salt and served hot with tomato sauce.',
        'image_alt': 'Basket of crispy golden French Fries',
    },
    {
        'category_slug': 'short-eats',
        'slug': 'hot-butter-cuttlefish',
        'title': 'Hot Butter Cuttlefish',
        'price': Decimal('1250.00'),
        'image': 'hot-butter-cuttlefish.jpg',
        'featured': False,
        'dietary_tag': 'Spicy',
        'prep_time': 20,
        'portion': 'Sharing Portion',
        'short_description': 'Crispy battered cuttlefish tossed in garlic butter, chili flakes, and fresh spring onions.',
        'description': 'Sri Lanka’s iconic restaurant starter: light, ultra-crispy fried cuttlefish rings wok-tossed in sizzling garlic butter, crushed red chilies, capsicum, and spring onions.',
        'image_alt': 'Plate of crispy Hot Butter Cuttlefish garnished with chili and scallions',
    },

    # Category 6: Burgers & Sandwiches
    {
        'category_slug': 'burgers-sandwiches',
        'slug': 'chicken-burger',
        'title': 'Chicken Burger',
        'price': Decimal('950.00'),
        'image': 'chicken-burger.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 15,
        'portion': 'Single Burger',
        'short_description': 'Juicy crispy chicken fillet with fresh lettuce, tomato, and house mayo in a toasted bun.',
        'description': 'Golden seasoned chicken fillet layered with crisp iceberg lettuce, sliced tomato, red onion, and creamy house mayonnaise inside a soft toasted brioche bun.',
        'image_alt': 'Toasted Chicken Burger with crisp lettuce and tomato',
    },
    {
        'category_slug': 'burgers-sandwiches',
        'slug': 'cheese-chicken-burger',
        'title': 'Cheese Chicken Burger',
        'price': Decimal('1150.00'),
        'image': 'cheese-chicken-burger.jpg',
        'featured': False,
        'dietary_tag': 'Contains Dairy',
        'prep_time': 15,
        'portion': 'Single Burger',
        'short_description': 'Crispy chicken fillet topped with melted cheddar cheese, crisp greens, and creamy sauce.',
        'description': 'Savory golden chicken burger crowned with rich melted cheddar cheese, crunchy lettuce, ripe tomato, pickles, and signature burger dressing on a toasted bun.',
        'image_alt': 'Cheese Chicken Burger with melted cheddar and fresh greens',
    },
    {
        'category_slug': 'burgers-sandwiches',
        'slug': 'beef-burger',
        'title': 'Beef Burger',
        'price': Decimal('1250.00'),
        'image': 'beef-burger.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 18,
        'portion': 'Single Burger',
        'short_description': 'Flame-grilled seasoned beef patty with cheddar, caramelized onions, lettuce, and house sauce.',
        'description': 'Thick, juicy grilled beef patty layered with crisp lettuce, vine tomato, savory caramelized onions, and smoky burger sauce on a lightly toasted sesame bun.',
        'image_alt': 'Grilled Beef Burger served on a toasted bun',
    },
    {
        'category_slug': 'burgers-sandwiches',
        'slug': 'club-sandwich',
        'title': 'Club Sandwich',
        'price': Decimal('1100.00'),
        'image': 'club-sandwich.jpg',
        'featured': False,
        'dietary_tag': 'Contains Meat',
        'prep_time': 15,
        'portion': 'Triple-Decker',
        'short_description': 'Triple-decker toasted sandwich layered with roast chicken, fried egg, cheese, and crisp veggies.',
        'description': 'Generous toasted triple-decker club sandwich stacked with seasoned shredded chicken, fried egg, cheddar cheese, crisp lettuce, tomato, and creamy mayonnaise, served with fries.',
        'image_alt': 'Triple-decker Club Sandwich quarters served with fries',
    },

    # Category 7: Desserts
    {
        'category_slug': 'desserts',
        'slug': 'watalappan',
        'title': 'Watalappan',
        'price': Decimal('400.00'),
        'image': 'watalappan.jpg',
        'featured': True,
        'dietary_tag': 'Vegetarian',
        'prep_time': 5,
        'portion': '1 Bowl',
        'short_description': 'Traditional Sri Lankan steamed coconut custard sweetened with rich kithul jaggery and cardamom.',
        'description': 'Silky, aromatic Sri Lankan watalappan steamed with thick coconut milk, pure kithul jaggery, eggs, nutmeg, and cardamom, garnished with roasted cashew nuts.',
        'image_alt': 'Bowl of Sri Lankan Watalappan topped with roasted cashews',
    },
    {
        'category_slug': 'desserts',
        'slug': 'curd-kithul-treacle',
        'title': 'Curd & Kithul Treacle',
        'price': Decimal('450.00'),
        'image': 'curd-kithul-treacle.jpg',
        'featured': False,
        'dietary_tag': 'Contains Dairy',
        'prep_time': 5,
        'portion': '1 Bowl',
        'short_description': 'Creamy traditional buffalo curd generously drizzled with pure golden Sri Lankan kithul treacle.',
        'description': 'Classic Sri Lankan dessert of thick, tangy clay-pot buffalo curd served chilled and crowned with rich, fragrant pure kithul palm treacle.',
        'image_alt': 'Bowl of creamy Sri Lankan Curd drizzled with Kithul Treacle',
    },
    {
        'category_slug': 'desserts',
        'slug': 'chocolate-brownie',
        'title': 'Chocolate Brownie',
        'price': Decimal('550.00'),
        'image': 'chocolate-brownie.jpg',
        'featured': False,
        'dietary_tag': 'Contains Dairy',
        'prep_time': 10,
        'portion': '1 Slice',
        'short_description': 'Warm, fudgy dark chocolate brownie with a crisp crinkle top and chocolate drizzle.',
        'description': 'Rich, decadent house-baked dark chocolate brownie served warm with a velvety fudgy center and a glossy chocolate glaze.',
        'image_alt': 'Rich fudgy Chocolate Brownie slice drizzled with chocolate',
    },
    {
        'category_slug': 'desserts',
        'slug': 'chocolate-lava-cake',
        'title': 'Chocolate Lava Cake',
        'price': Decimal('650.00'),
        'image': 'chocolate-lava-cake.jpg',
        'featured': False,
        'dietary_tag': 'Contains Dairy',
        'prep_time': 15,
        'portion': '1 Cake',
        'short_description': 'Warm dark chocolate cake with a luscious molten chocolate center.',
        'description': 'Baked-to-order warm chocolate cake featuring a delicate sponge exterior that opens to reveal a flowing molten dark chocolate heart.',
        'image_alt': 'Warm Chocolate Lava Cake with molten chocolate center',
    },

    # Category 8: Beverages
    {
        'category_slug': 'beverages',
        'slug': 'iced-milo',
        'title': 'Iced Milo',
        'price': Decimal('450.00'),
        'image': 'iced-milo.jpg',
        'featured': False,
        'dietary_tag': 'Contains Dairy',
        'prep_time': 5,
        'portion': '350 ml',
        'short_description': 'Chilled chocolate-malt Milo blended creamy over ice and topped with extra Milo powder.',
        'description': 'Sri Lankan café favorite: cold, creamy chocolate-malt Milo poured over ice and finished with a generous dusting of crunchy Milo powder.',
        'image_alt': 'Tall glass of chilled Iced Milo topped with malt powder',
    },
    {
        'category_slug': 'beverages',
        'slug': 'faluda',
        'title': 'Faluda',
        'price': Decimal('550.00'),
        'image': 'faluda.jpg',
        'featured': False,
        'dietary_tag': 'Contains Dairy',
        'prep_time': 5,
        'portion': '350 ml',
        'short_description': 'Refreshing rose-flavored milk drink layered with basil seeds, jelly, and vanilla ice cream.',
        'description': 'Classic Sri Lankan chilled rose milk drink layered with ruby jelly cubes, sweet kasakasa basil seeds, vermicelli, and crowned with a scoop of creamy vanilla ice cream.',
        'image_alt': 'Tall glass of pink Sri Lankan Faluda with ice cream and jelly',
    },
    {
        'category_slug': 'beverages',
        'slug': 'fresh-lime-juice',
        'title': 'Fresh Lime Juice',
        'price': Decimal('350.00'),
        'image': 'fresh-lime-juice.jpg',
        'featured': False,
        'dietary_tag': 'Vegetarian',
        'prep_time': 5,
        'portion': '350 ml',
        'short_description': 'Freshly squeezed Sri Lankan lime juice lightly sweetened and served chilled over ice.',
        'description': 'Zesty, thirst-quenching freshly squeezed local lime juice balanced with cane sugar, a pinch of salt, chilled water, and fresh mint over ice.',
        'image_alt': 'Chilled glass of Fresh Lime Juice garnished with lime slices',
    },
    {
        'category_slug': 'beverages',
        'slug': 'king-coconut',
        'title': 'King Coconut',
        'price': Decimal('300.00'),
        'image': 'king-coconut.jpg',
        'featured': False,
        'dietary_tag': 'Vegetarian',
        'prep_time': 5,
        'portion': '1 Fresh Thambili',
        'short_description': 'Naturally sweet, refreshing chilled Sri Lankan golden king coconut (Thambili).',
        'description': 'Chilled whole Sri Lankan golden king coconut (Thambili), freshly opened to order for pure, naturally hydrating tropical refreshment.',
        'image_alt': 'Chilled golden Sri Lankan King Coconut with straw',
    },
]


class Command(BaseCommand):
    help = (
        'Idempotently replaces the active Little Lemon menu with the 40-product '
        'Sri Lankan restaurant menu while preserving all historical orders and order items.'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--source-dir',
            type=str,
            default=str(DEFAULT_SOURCE_IMAGES_DIR),
            help='Path to the directory containing the 40 source menu JPEG images.',
        )
        parser.add_argument(
            '--max-dimension',
            type=int,
            default=800,
            help='Maximum width/height in pixels for optimized copies in media/menu/ (default: 800).',
        )
        parser.add_argument(
            '--jpeg-quality',
            type=int,
            default=84,
            help='JPEG quality (1-95) for optimized copies in media/menu/ (default: 84).',
        )

    def _prepare_images(self, source_dir: Path, max_dim: int, quality: int):
        if not source_dir.exists() or not source_dir.is_dir():
            raise CommandError(f'Source images directory not found: {source_dir}')

        dest_dir = Path(settings.MEDIA_ROOT) / 'menu'
        dest_dir.mkdir(parents=True, exist_ok=True)

        missing = []
        for item in MENU_ITEMS_DATA:
            src_path = source_dir / item['image']
            if not src_path.is_file():
                missing.append(str(src_path))
        if missing:
            raise CommandError(
                f'Missing {len(missing)} required source image(s): {", ".join(missing[:5])}'
            )

        copied_count = 0
        for item in MENU_ITEMS_DATA:
            src_path = source_dir / item['image']
            dest_path = dest_dir / item['image']

            with Image.open(src_path) as img:
                if img.mode not in ('RGB', 'L'):
                    img = img.convert('RGB')
                elif img.mode == 'L':
                    img = img.convert('RGB')

                if max(img.size) > max_dim:
                    img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

                img.save(
                    dest_path,
                    format='JPEG',
                    quality=quality,
                    optimize=True,
                    progressive=True,
                )
                copied_count += 1

        return copied_count

    def handle(self, *args, **options):
        source_dir = Path(options['source_dir'])
        max_dim = options['max_dimension']
        quality = options['jpeg_quality']

        # 1. Verify and copy/optimize all 40 images before mutating the database
        images_copied = self._prepare_images(source_dir, max_dim, quality)

        target_category_slugs = {c['slug'] for c in CATEGORIES_DATA}
        target_item_slugs = {i['slug'] for i in MENU_ITEMS_DATA}

        categories_created = 0
        categories_updated = 0
        items_created = 0
        items_updated = 0
        legacy_marked_unavailable = 0
        legacy_deleted = 0
        legacy_categories_deleted = 0

        with transaction.atomic():
            # 2. Upsert the 8 target categories
            categories_by_slug = {}
            for cat_def in CATEGORIES_DATA:
                existing = (
                    Category.objects.filter(slug__iexact=cat_def['slug']).first()
                    or Category.objects.filter(title__iexact=cat_def['title']).first()
                )
                if existing:
                    changed = (
                        existing.slug != cat_def['slug']
                        or existing.title != cat_def['title']
                    )
                    if changed:
                        existing.slug = cat_def['slug']
                        existing.title = cat_def['title']
                        existing.save(update_fields=['slug', 'title'])
                        categories_updated += 1
                    categories_by_slug[cat_def['slug']] = existing
                else:
                    created_cat = Category.objects.create(
                        slug=cat_def['slug'],
                        title=cat_def['title'],
                    )
                    categories_created += 1
                    categories_by_slug[cat_def['slug']] = created_cat

            # 3. Handle obsolete legacy menu items safely without touching historical orders or carts
            legacy_items = MenuItem.objects.exclude(slug__in=target_item_slugs)
            for legacy in legacy_items:
                is_referenced_by_order = OrderItem.objects.filter(menuitem=legacy).exists()
                is_referenced_by_cart = Cart.objects.filter(menuitem=legacy).exists()

                if is_referenced_by_order or is_referenced_by_cart:
                    if legacy.available or legacy.featured:
                        legacy.available = False
                        legacy.featured = False
                        legacy.save(update_fields=['available', 'featured'])
                        legacy_marked_unavailable += 1
                else:
                    legacy.delete()
                    legacy_deleted += 1

            # 4. Upsert all 40 Sri Lankan menu items
            for item_def in MENU_ITEMS_DATA:
                category = categories_by_slug[item_def['category_slug']]
                defaults = {
                    'title': item_def['title'],
                    'price': item_def['price'],
                    'featured': item_def['featured'],
                    'category': category,
                    'short_description': item_def['short_description'],
                    'description': item_def['description'],
                    'dietary_tag': item_def['dietary_tag'],
                    'available': True,
                    'prep_time': item_def['prep_time'],
                    'image': f"menu/{item_def['image']}",
                    'image_alt': item_def['image_alt'],
                    'portion': item_def['portion'],
                }
                _, created = MenuItem.objects.update_or_create(
                    slug=item_def['slug'],
                    defaults=defaults,
                )
                if created:
                    items_created += 1
                else:
                    items_updated += 1

            # 5. Clean up any obsolete categories that now have 0 menu items
            obsolete_empty_categories = Category.objects.exclude(
                slug__in=target_category_slugs
            )
            for old_cat in obsolete_empty_categories:
                if not old_cat.menuitem_set.exists():
                    old_cat.delete()
                    legacy_categories_deleted += 1

        active_items_count = MenuItem.objects.filter(available=True).count()
        active_categories_count = (
            Category.objects.filter(menuitem__available=True).distinct().count()
        )

        self.stdout.write(
            self.style.SUCCESS(
                f'Sri Lankan menu sync complete:\n'
                f'  Images copied & optimized: {images_copied}\n'
                f'  Categories created: {categories_created}, updated: {categories_updated}, '
                f'empty legacy deleted: {legacy_categories_deleted}\n'
                f'  Menu items created: {items_created}, updated: {items_updated}\n'
                f'  Legacy items marked unavailable (preserved): {legacy_marked_unavailable}\n'
                f'  Legacy unreferenced items deleted: {legacy_deleted}\n'
                f'  Active categories: {active_categories_count} | Active menu items: {active_items_count}'
            )
        )
