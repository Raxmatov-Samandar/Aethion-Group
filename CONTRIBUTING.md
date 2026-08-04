# Aethion Group — hissa qo'shish qo'llanmasi

Bu loyihaga o'zgartirish kiritishdan oldin shu qo'llanmani o'qib chiqing. `main` branch himoyalangan — unga to'g'ridan-to'g'ri push qilib bo'lmaydi, faqat Pull Request (PR) orqali.

## Birinchi marta sozlash

```bash
git clone https://github.com/Raxmatov-Samandar/Aethion-Group.git
cd Aethion-Group
git config user.name "Ismingiz Familiyangiz"
git config user.email "sizning@emailingiz.com"
npm install
```

`.env` faylini yarating (`.env.example` asosida) va Supabase URL/anon key'ni admin'dan so'rab qo'ying. `.env` hech qachon git'ga commit qilinmaydi.

## Har safar o'zgartirish kiritishda

**1. Yangi branch oching** (to'g'ridan-to'g'ri `main`da ishlamang):

```bash
git checkout main
git pull
git checkout -b feature/qisqa-nom
```

Branch nomlash: `feature/...` (yangi funksiya), `fix/...` (xato tuzatish), masalan `feature/xodim-filtri` yoki `fix/login-xato`.

**2. O'zgartiring va test qiling**

```bash
npm run dev
```

http://localhost:5173 da o'zgarishni tekshiring.

**3. Commit qiling**

```bash
git add .
git commit -m "Nima o'zgartirilgani, qisqa va aniq"
```

**4. Push qiling**

```bash
git push origin feature/qisqa-nom
```

**5. Pull Request oching**

GitHub'da repo sahifasiga o'tsangiz "Compare & pull request" tugmasi chiqadi. Bosing, sarlavha va tavsif yozing (nima uchun, nima o'zgardi), **Create pull request**.

**6. Ko'rib chiqish va merge**

Admin PR'ni tekshiradi. Kerak bo'lsa izoh qoladi — o'zgartirib qayta push qilsangiz, PR avtomatik yangilanadi. Tasdiqlangandan keyin admin **Merge** qiladi.

## Qoidalar

- `main`ga to'g'ridan-to'g'ri push qilishga urinmang — bloklangan.
- Bir PR — bir mavzu. Bir nechta bog'liq bo'lmagan o'zgarishni bitta PR'ga qo'shmang.
- `.env`, API kalitlar, parollarni hech qachon commit qilmang.
- Commit xabarlarini o'zbek yoki ingliz tilida, aniq va qisqa yozing.

## Muammo bo'lsa

`git status`, `git log --oneline -5` buyruqlari chiqargan natijani admin'ga yuboring.
