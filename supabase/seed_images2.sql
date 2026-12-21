-- 그림 연결(2026-12-21): 굴메 새 그림, 지름떡 그림 교체. Supabase SQL 편집기에서 실행하세요. 다시 실행해도 같은 결과예요.
update public.words set data = data || $j${"이미지":"images/white-oil-cake.png","이미지 출처":"AI로 만든 이미지(Gemini), 2026-12-21 지름떡 뜻에 맞게 다시 만듦"}$j$::jsonb where id = 45;
update public.words set data = data || $j${"이미지":"images/shadow.png","이미지 출처":"AI로 만든 이미지(Gemini)"}$j$::jsonb where id = 101;
