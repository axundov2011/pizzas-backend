# Pizza backend

Node.js, Express və MongoDB ilə pizza kataloqu və sifariş API-si.

## Başlatmaq

1. MongoDB Atlas-da database istifadəçisi yaradın və Network Access bölməsində cari IP ünvanına icazə verin.
2. Layihə qovluğunda `.env` faylında `MONGODB_URI` dəyərini Atlas-dakı bağlantı ünvanı ilə təyin edin. Şifrə yerinə öz database istifadəçinizin şifrəsini yazın; URL-dəki xüsusi simvolları URL-encode edin. Database adı `pizza` olmalıdır. `.env` faylını paylaşmayın və Git-ə əlavə etməyin.
3. Kateqoriyaları yaradın və ya yeniləyin:

   ```sh
   npm run seed:categories
   ```

4. Backend-i başladın:

   ```sh
   npm run dev
   ```

   `npm start` inkişaf rejimi olmayan işə salma üçündür. Standart ünvan `http://localhost:5000`-dir.

İlkin pizza məlumatlarını əlavə etmək üçün `npm run seed:pizzas` işlədin. Bu əmr yalnız `pizzas` kolleksiyası boş olduqda işləyir və mövcud pizzaları dəyişdirmir. İlkin məlumatlarda hər pizzanın ilk ölçüsü baza qiymətindən, ikinci ölçüsü baza qiymətinin 120%-dən, üçüncü ölçüsü isə 145%-dən hesablanır və ən yaxın tam ədədə yuvarlaqlaşdırılır. Xəmir növü qiymətə təsir etmir.

Əvvəldən əlavə edilmiş səkkiz ilkin pizzanın qiymətlərini bu qaydaya keçirmək üçün `npm run update:pizza-prices` işlədin. Əmr qiymətləri artıq yenilənmiş pizzaları ötürür və gözlənilmədən dəyişmiş variantlarla qarşılaşdıqda dayanır; əvvəlki sifarişlər dəyişmir.

Şəkilləri `public/img` qovluğuna yerləşdirib `imageUrl`-də `/img/filename.jpg` kimi göstərə və ya xarici şəkil URL-lərindən istifadə edə bilərsiniz.

## Məlumat modeli

Pizza sənədi:

```json
{
  "name": "Pepperoni",
  "description": "",
  "imageUrl": "/img/pepperoni.jpg",
  "category": 1,
  "variants": [
    { "size": 30, "type": "thin", "price": 395 },
    { "size": 30, "type": "traditional", "price": 420 }
  ],
  "rating": 4.8,
  "popularity": 120
}
```

`category` kateqoriyanın `code` dəyəridir. Kateqoriya kodları: `1` Ətli, `2` Vegetarian, `3` Qril, `4` Acılı. “Hamısı” ayrıca sənəd deyil; kateqoriya filtri göndərməmək kifayətdir. Xəmir növü yalnız `thin` və `traditional` ola bilər. Ölçü və xəmir növünün hər kombinasiyası üçün qiymət `variants` daxilində saxlanır.

## API

### Autentifikasiya və kart

`.env` faylında `JWT_SECRET` (ən azı 32 simvol) məcburidir. Qorunan endpoint-lərə `Authorization: Bearer <token>` header-i göndərilir. Token yoxdursa və ya etibarsızdırsa, cavab `401` və `code: "AUTH_REQUIRED"` olur; frontend bu halda register səhifəsinə yönləndirməlidir.

- `POST /api/auth/register` — gövdə: `{ firstName, lastName, email, phone, password }` (parol 8-72 simvol). Cavab: `{ token, user }`. Eyni email ikinci dəfə `409` qaytarır.
- `POST /api/auth/login` — `{ email, password }` → `{ token, user }`.
- `GET /api/auth/me` — cari istifadəçi; `user.hasCard` kart əlavə edilib-edilmədiyini göstərir.
- `PUT /api/users/me/card` — gövdə: `{ cardNumber, holderName, expiry: "MM/YY", cvv }`. Yalnız Visa/Mastercard, Luhn yoxlaması və müddət yoxlanılır. Test kartı: `4242 4242 4242 4242`. Tam nömrə və CVV saxlanılmır; yalnız `brand`, `last4`, bitmə tarixi və sahibin adı saxlanılır.
- `DELETE /api/users/me/card` — kartı silir.

### Sifarişlər (giriş məcburidir)

`POST /api/orders` kartı olmayan istifadəçiyə `403` və `code: "CARD_REQUIRED"` qaytarır; frontend bu halda kart səhifəsini açmalıdır. `GET /api/orders` və `GET /api/orders/:id` yalnız cari istifadəçinin sifarişlərini qaytarır. `fake-pay` də yalnız sifarişin sahibi üçün işləyir.

### Pizzalar və digər endpoint-lər

- `GET /api/pizzas` — pizza siyahısı. `category`, `search`, `sortBy`, `order`, `page`, `limit` query parametrlərini qəbul edir. Misal: `/api/pizzas?category=2&search=pep&sortBy=price&order=asc&page=1&limit=4`. `sortBy` dəyərləri: `price`, `name`, `popularity`, `rating`. Cavabda `pizzas`, `totalItems` və `totalPages` qaytarılır.
- `GET /api/pizzas/:id` — ID-yə görə tək pizza.
- Frontend seçilmiş ölçü və xəmir növünə uyğun qiyməti pizza obyektinin `variants` siyahısından (`size`, `type`, `price`) götürməlidir. Sifarişin yekun qiymətini backend yenə bazadan hesablayır.
- `GET /api/categories` — kateqoriyalar.
- `POST /api/orders` — sifariş yaradır. Gövdə nümunəsi:

  ```json
  {
    "items": [
      { "pizzaId": "MongoDB_OBJECT_ID", "size": 30, "type": "thin", "count": 2 }
    ]
  }
  ```

  Göndərilən hər sətir üçün ID, ölçü, xəmir növü və say yoxlanılır. Qiymət sorğudan qəbul edilmir: server `pizzaId`, `size` və `type` uyğun variantın qiymətini MongoDB-dən götürür və sifarişin cəmini özü hesablayır. Cavabda `order.status` `pending_payment` olur, `payment.token` və `payment.endpoint` qaytarılır. Frontend öz ödəniş səhifəsini açıb istifadəçiyə nəticə seçdirə bilər.
- `POST /api/orders/:id/fake-pay` — sifariş cavabındakı `payment.endpoint` ünvanına `{"result":"success","token":"payment.token"}` və ya `{"result":"fail","token":"payment.token"}` göndərir. Nəticədə status `paid` və ya `failed` olur; token bir dəfə istifadə edilə bilər. Bu endpoint real ödəniş etmir.

Ödəniş adapterini sonradan real gateway ilə əvəzləyərkən sifarişin qiymət hesablaması və `pending_payment` sifariş yaradılması dəyişməz qala bilər. Real ödənişdə `paid` statusunu yalnız gateway-in imzalı webhook/callback-ini serverdə yoxladıqdan sonra təyin edin; frontend-dən gələn nəticəyə etibar etməyin. Saxta ödəniş endpointi production mühitində deaktivdir.

API cavabları JSON formatındadır. Server üçün `MONGODB_URI` mühit dəyişəni məcburidir.
