"""Bilingual course content.

Every vocabulary item and sentence is written once with both its French and English
form. The generator reads this data in either direction, so the same topics build
"French for English speakers" and "English for French speakers".

`alt_fr` / `alt_en` list extra accepted answers for free-text grading.
"""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class Item:
    fr: str
    en: str
    emoji: str


@dataclass(frozen=True)
class Sentence:
    fr: str
    en: str
    alt_fr: tuple[str, ...] = ()
    alt_en: tuple[str, ...] = ()


@dataclass(frozen=True)
class Topic:
    key: str
    title_en: str
    title_fr: str
    icon: str
    items: tuple[Item, ...]
    sentences: tuple[Sentence, ...]


@dataclass(frozen=True)
class UnitSpec:
    title_en: str
    title_fr: str
    desc_en: str
    desc_fr: str
    color: str
    topics: tuple[Topic, ...] = field(default_factory=tuple)


def S(fr: str, en: str, alt_fr: tuple[str, ...] = (), alt_en: tuple[str, ...] = ()) -> Sentence:
    return Sentence(fr, en, tuple(alt_fr), tuple(alt_en))


GREETINGS = Topic(
    "greetings", "Greetings", "Salutations", "wave",
    (
        Item("bonjour", "hello", "👋"),
        Item("au revoir", "goodbye", "🙋"),
        Item("merci", "thank you", "🙏"),
        Item("oui", "yes", "✅"),
        Item("non", "no", "❌"),
        Item("salut", "hi", "😀"),
        Item("s'il vous plaît", "please", "🥺"),
        Item("bonsoir", "good evening", "🌙"),
    ),
    (
        S("Bonjour, ça va ?", "Hello, how are you?",
          ("Bonjour, comment ça va ?", "Bonjour, comment allez-vous ?", "Salut, ça va ?"),
          ("Hello, how's it going?", "Hi, how are you?", "Hello, how are things?")),
        S("Ça va bien, merci.", "I am fine, thank you.",
          ("Je vais bien, merci.", "Ça va bien, merci beaucoup."),
          ("I'm fine, thank you.", "I'm fine, thanks.", "I am well, thank you.", "I'm well, thanks.",
           "Fine, thank you.", "I am fine, thanks.")),
        S("Au revoir et merci !", "Goodbye and thank you!", (), ("Goodbye and thanks!", "Bye and thank you!")),
        S("Oui, merci beaucoup.", "Yes, thank you very much.", (), ("Yes, thanks a lot.", "Yes, thank you so much.")),
        S("Bonsoir, madame.", "Good evening, madam.", (), ("Good evening, ma'am.",)),
        S("Salut, je m'appelle Léa.", "Hi, my name is Léa.",
          ("Bonjour, je m'appelle Léa.", "Salut, je suis Léa."),
          ("Hi, I am Léa.", "Hi, I'm Léa.", "Hello, my name is Léa.")),
    ),
)

CAFE = Topic(
    "cafe", "At the café", "Au café", "coffee",
    (
        Item("le café", "the coffee", "☕"),
        Item("le thé", "the tea", "🍵"),
        Item("l'eau", "the water", "💧"),
        Item("le lait", "the milk", "🥛"),
        Item("le pain", "the bread", "🍞"),
        Item("le croissant", "the croissant", "🥐"),
        Item("le gâteau", "the cake", "🍰"),
        Item("le jus", "the juice", "🧃"),
    ),
    (
        S("Un café, s'il vous plaît.", "A coffee, please.", ("Un café, s'il te plaît.",), ("One coffee, please.",)),
        S("Je bois de l'eau.", "I drink water.", (), ("I am drinking water.", "I'm drinking water.")),
        S("Le thé est chaud.", "The tea is hot.", (), ("The tea's hot.",)),
        S("Je mange un croissant.", "I eat a croissant.", (), ("I am eating a croissant.", "I'm eating a croissant.")),
        S("Le pain est bon.", "The bread is good.", (), ("The bread's good.",)),
        S("Tu veux du lait ?", "Do you want milk?",
          ("Veux-tu du lait ?", "Est-ce que tu veux du lait ?"),
          ("Do you want some milk?", "You want milk?", "Would you like milk?", "Would you like some milk?")),
    ),
)

PEOPLE = Topic(
    "people", "People", "Les gens", "person",
    (
        Item("l'homme", "the man", "👨"),
        Item("la femme", "the woman", "👩"),
        Item("le garçon", "the boy", "👦"),
        Item("la fille", "the girl", "👧"),
        Item("l'ami", "the friend", "🤝"),
        Item("le professeur", "the teacher", "🧑‍🏫"),
        Item("l'enfant", "the child", "🧒"),
        Item("le médecin", "the doctor", "🧑‍⚕️"),
    ),
    (
        S("Je suis un homme.", "I am a man.", (), ("I'm a man.",)),
        S("La fille est petite.", "The girl is small.", (), ("The girl is little.", "The girl is short.")),
        S("Le garçon mange du pain.", "The boy eats bread.", (), ("The boy is eating bread.", "The boy eats some bread.")),
        S("Il est médecin.", "He is a doctor.", ("C'est un médecin.",), ("He's a doctor.",)),
        S("Tu es mon ami.", "You are my friend.", ("Tu es mon amie.",), ("You're my friend.",)),
        S("Le professeur est gentil.", "The teacher is kind.", ("La professeure est gentille.",),
          ("The teacher is nice.",)),
    ),
)

FAMILY = Topic(
    "family", "Family", "La famille", "home",
    (
        Item("la mère", "the mother", "👩‍👧"),
        Item("le père", "the father", "👨‍👦"),
        Item("le frère", "the brother", "🧑"),
        Item("la sœur", "the sister", "👱‍♀️"),
        Item("le bébé", "the baby", "👶"),
        Item("le chien", "the dog", "🐶"),
        Item("la grand-mère", "the grandmother", "👵"),
        Item("le grand-père", "the grandfather", "👴"),
    ),
    (
        S("Ma mère est grande.", "My mother is tall.", (), ("My mom is tall.", "My mum is tall.")),
        S("J'ai un frère.", "I have a brother.", (), ("I have one brother.", "I've got a brother.")),
        S("Mon père boit du café.", "My father drinks coffee.", (),
          ("My father is drinking coffee.", "My dad drinks coffee.")),
        S("Le bébé dort.", "The baby is sleeping.", (), ("The baby sleeps.", "The baby's sleeping.")),
        S("Nous avons un chien.", "We have a dog.", (), ("We've got a dog.",)),
        S("Ma sœur s'appelle Marie.", "My sister's name is Marie.", (),
          ("My sister is called Marie.", "My sister is named Marie.")),
    ),
)

FOOD = Topic(
    "food", "Food", "La nourriture", "apple",
    (
        Item("le fromage", "the cheese", "🧀"),
        Item("la pomme", "the apple", "🍎"),
        Item("le poulet", "the chicken", "🍗"),
        Item("le riz", "the rice", "🍚"),
        Item("la soupe", "the soup", "🍲"),
        Item("l'orange", "the orange", "🍊"),
        Item("la banane", "the banana", "🍌"),
        Item("le poisson", "the fish", "🐟"),
    ),
    (
        S("J'aime le fromage.", "I like cheese.", ("J'adore le fromage.",), ("I love cheese.", "I like the cheese.")),
        S("La soupe est froide.", "The soup is cold.", (), ("The soup's cold.",)),
        S("Elle mange une banane.", "She eats a banana.", (), ("She is eating a banana.", "She's eating a banana.")),
        S("Nous mangeons du poisson.", "We eat fish.", (), ("We are eating fish.", "We're eating fish.")),
        S("Le poulet est délicieux.", "The chicken is delicious.", (), ("The chicken's delicious.",)),
        S("Je voudrais du riz.", "I would like rice.", ("Je veux du riz.",),
          ("I would like some rice.", "I'd like some rice.", "I'd like rice.")),
    ),
)

COLORS = Topic(
    "colors", "Colors", "Les couleurs", "palette",
    (
        Item("rouge", "red", "🔴"),
        Item("bleu", "blue", "🔵"),
        Item("vert", "green", "🟢"),
        Item("jaune", "yellow", "🟡"),
        Item("noir", "black", "⚫"),
        Item("blanc", "white", "⚪"),
        Item("violet", "purple", "🟣"),
        Item("marron", "brown", "🟤"),
    ),
    (
        S("La pomme est rouge.", "The apple is red.", (), ("The apple's red.",)),
        S("Le ciel est bleu.", "The sky is blue.", (), ("The sky's blue.",)),
        S("J'ai un chat noir.", "I have a black cat.", (), ("I've got a black cat.",)),
        S("La banane est jaune.", "The banana is yellow.", (), ("The banana's yellow.",)),
        S("Ma voiture est blanche.", "My car is white.", (), ()),
        S("J'aime le vert.", "I like green.", ("J'adore le vert.",), ("I love green.", "I like the color green.")),
    ),
)

NUMBERS = Topic(
    "numbers", "Numbers", "Les nombres", "hash",
    (
        Item("un", "one", "1️⃣"),
        Item("deux", "two", "2️⃣"),
        Item("trois", "three", "3️⃣"),
        Item("quatre", "four", "4️⃣"),
        Item("cinq", "five", "5️⃣"),
        Item("sept", "seven", "7️⃣"),
        Item("huit", "eight", "8️⃣"),
        Item("dix", "ten", "🔟"),
    ),
    (
        S("J'ai deux chats.", "I have two cats.", (), ("I've got two cats.",)),
        S("Il a trois sœurs.", "He has three sisters.", (), ("He's got three sisters.",)),
        S("Nous avons cinq pommes.", "We have five apples.", (), ("We've got five apples.",)),
        S("Elle a dix ans.", "She is ten years old.", (), ("She is ten.", "She's ten years old.", "She's ten.")),
        S("Un café et deux thés.", "One coffee and two teas.", (), ("A coffee and two teas.",)),
        S("Je compte jusqu'à sept.", "I count to seven.", (), ("I am counting to seven.", "I'm counting to seven.")),
    ),
)

ANIMALS = Topic(
    "animals", "Animals", "Les animaux", "paw",
    (
        Item("le chat", "the cat", "🐱"),
        Item("l'oiseau", "the bird", "🐦"),
        Item("le cheval", "the horse", "🐴"),
        Item("la vache", "the cow", "🐮"),
        Item("le lapin", "the rabbit", "🐰"),
        Item("la souris", "the mouse", "🐭"),
        Item("l'ours", "the bear", "🐻"),
        Item("le canard", "the duck", "🦆"),
    ),
    (
        S("Le chat dort.", "The cat is sleeping.", (), ("The cat sleeps.", "The cat's sleeping.")),
        S("L'oiseau chante.", "The bird sings.", (), ("The bird is singing.", "The bird's singing.")),
        S("Le cheval est grand.", "The horse is big.", (), ("The horse is tall.", "The horse is large.")),
        S("La vache mange de l'herbe.", "The cow eats grass.", (), ("The cow is eating grass.",)),
        S("J'aime les lapins.", "I like rabbits.", ("J'adore les lapins.",), ("I love rabbits.",)),
        S("La souris est petite.", "The mouse is small.", (), ("The mouse is little.",)),
    ),
)

TRAVEL = Topic(
    "travel", "Travel", "Le voyage", "plane",
    (
        Item("l'avion", "the plane", "✈️"),
        Item("le train", "the train", "🚆"),
        Item("la valise", "the suitcase", "🧳"),
        Item("le billet", "the ticket", "🎫"),
        Item("l'hôtel", "the hotel", "🏨"),
        Item("la plage", "the beach", "🏖️"),
        Item("le passeport", "the passport", "🛂"),
        Item("la carte", "the map", "🗺️"),
    ),
    (
        S("Où est la gare ?", "Where is the train station?", (),
          ("Where is the station?", "Where's the station?", "Where's the train station?")),
        S("J'ai un billet de train.", "I have a train ticket.", (), ("I've got a train ticket.",)),
        S("L'avion est en retard.", "The plane is late.", (), ("The plane is delayed.", "The plane's late.")),
        S("Ma valise est lourde.", "My suitcase is heavy.", (), ()),
        S("L'hôtel est près de la plage.", "The hotel is near the beach.", (),
          ("The hotel is close to the beach.", "The hotel's near the beach.")),
        S("Nous allons à Paris.", "We are going to Paris.", (), ("We're going to Paris.", "We go to Paris.")),
    ),
)

CITY = Topic(
    "city", "In the city", "En ville", "building",
    (
        Item("la rue", "the street", "🛣️"),
        Item("la voiture", "the car", "🚗"),
        Item("le bus", "the bus", "🚌"),
        Item("la gare", "the station", "🚉"),
        Item("le restaurant", "the restaurant", "🍽️"),
        Item("l'école", "the school", "🏫"),
        Item("le parc", "the park", "🌳"),
        Item("la banque", "the bank", "🏦"),
    ),
    (
        S("Le restaurant est ouvert.", "The restaurant is open.", (), ("The restaurant's open.",)),
        S("Je prends le bus.", "I take the bus.", (), ("I am taking the bus.", "I'm taking the bus.")),
        S("L'école est fermée.", "The school is closed.", (), ("The school's closed.",)),
        S("La banque est à gauche.", "The bank is on the left.", (), ("The bank's on the left.",)),
        S("Le parc est grand.", "The park is big.", (), ("The park is large.",)),
        S("Il y a une voiture dans la rue.", "There is a car in the street.", (),
          ("There's a car in the street.", "There is a car on the street.", "There's a car on the street.")),
    ),
)

DAYS = Topic(
    "days", "Days", "Les jours", "calendar",
    (
        Item("lundi", "Monday", "📅"),
        Item("mardi", "Tuesday", "📅"),
        Item("mercredi", "Wednesday", "📅"),
        Item("jeudi", "Thursday", "📅"),
        Item("vendredi", "Friday", "📅"),
        Item("samedi", "Saturday", "📅"),
        Item("dimanche", "Sunday", "📅"),
        Item("aujourd'hui", "today", "📅"),
    ),
    (
        S("Aujourd'hui, c'est lundi.", "Today is Monday.", ("Aujourd'hui, nous sommes lundi.",),
          ("It's Monday today.", "Today it is Monday.", "It is Monday today.")),
        S("Je travaille le mardi.", "I work on Tuesdays.", (), ("I work on Tuesday.", "I work Tuesdays.")),
        S("Le week-end, je dors.", "On the weekend, I sleep.", (),
          ("On weekends, I sleep.", "At the weekend, I sleep.", "On the weekend I sleep.")),
        S("Demain, c'est vendredi.", "Tomorrow is Friday.", (), ("Tomorrow it is Friday.", "It's Friday tomorrow.")),
        S("Nous dînons ensemble dimanche.", "We have dinner together on Sunday.", (),
          ("We eat dinner together on Sunday.", "We are having dinner together on Sunday.",
           "We're having dinner together on Sunday.")),
        S("Samedi, je vais au parc.", "On Saturday, I go to the park.", (),
          ("On Saturday, I'm going to the park.", "On Saturday I am going to the park.", "Saturday, I go to the park.")),
    ),
)

FEELINGS = Topic(
    "feelings", "Feelings", "Les émotions", "heart",
    (
        Item("heureux", "happy", "😄"),
        Item("triste", "sad", "😢"),
        Item("fatigué", "tired", "😴"),
        Item("malade", "sick", "🤒"),
        Item("en colère", "angry", "😠"),
        Item("calme", "calm", "😌"),
        Item("surpris", "surprised", "😮"),
        Item("nerveux", "nervous", "😬"),
    ),
    (
        S("Je suis très fatigué.", "I am very tired.", ("Je suis très fatiguée.",), ("I'm very tired.", "I am really tired.")),
        S("Elle est triste aujourd'hui.", "She is sad today.", (), ("She's sad today.",)),
        S("Nous sommes heureux.", "We are happy.", ("Nous sommes heureuses.",), ("We're happy.",)),
        S("Mon frère est malade.", "My brother is sick.", (), ("My brother is ill.", "My brother's sick.")),
        S("Tu es en colère ?", "Are you angry?", ("Es-tu en colère ?", "Est-ce que tu es en colère ?"), ("Are you mad?",)),
        S("Le chat est calme.", "The cat is calm.", (), ("The cat's calm.",)),
    ),
)


UNITS: tuple[UnitSpec, ...] = (
    UnitSpec("Basics", "Les bases",
             "Greet people, order at a café, talk about people and family",
             "Saluer, commander au café, parler des gens et de la famille",
             "green", (GREETINGS, CAFE, PEOPLE, FAMILY)),
    UnitSpec("Everyday life", "La vie quotidienne",
             "Describe food, colors, numbers and animals",
             "Décrire la nourriture, les couleurs, les nombres et les animaux",
             "purple", (FOOD, COLORS, NUMBERS, ANIMALS)),
    UnitSpec("Getting around", "Se déplacer",
             "Travel, find your way in the city, talk about days and feelings",
             "Voyager, se repérer en ville, parler des jours et des émotions",
             "blue", (TRAVEL, CITY, DAYS, FEELINGS)),
)
