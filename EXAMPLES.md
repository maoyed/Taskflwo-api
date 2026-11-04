# 💡 أمثلة الاستخدام - Usage Examples

هذا الملف يحتوي على أمثلة عملية لاستخدام API بطرق مختلفة.

---

## 📑 الفهرس

1. [أمثلة cURL (PowerShell)](#1-curl-powershell)
2. [أمثلة JavaScript (Fetch API)](#2-javascript-fetch-api)
3. [أمثلة JavaScript (Axios)](#3-javascript-axios)
4. [أمثلة Python (requests)](#4-python-requests)
5. [أمثلة C# (.NET)](#5-c-net)
6. [أمثلة Postman](#6-postman)
7. [سيناريوهات كاملة](#7-سيناريوهات-كاملة)

---

## 1. cURL (PowerShell)

### جلب جميع الملاحظات
```powershell
curl http://localhost:3000/notes
```

### جلب ملاحظة محددة
```powershell
curl http://localhost:3000/notes/1
```

### إضافة ملاحظة جديدة
```powershell
$body = @{
    title = "قائمة المشتريات"
    content = "شراء الخضروات والفواكه"
    done = $false
} | ConvertTo-Json

curl -X POST http://localhost:3000/notes `
  -H "Content-Type: application/json" `
  -d $body
```

### تحديث ملاحظة
```powershell
$body = @{
    done = $true
} | ConvertTo-Json

curl -X PUT http://localhost:3000/notes/1 `
  -H "Content-Type: application/json" `
  -d $body
```

### حذف ملاحظة
```powershell
curl -X DELETE http://localhost:3000/notes/1
```

### فلترة الملاحظات المكتملة
```powershell
curl http://localhost:3000/notes?done=true
```

### فلترة الملاحظات النشطة
```powershell
curl http://localhost:3000/notes?done=false
```

---

## 2. JavaScript (Fetch API)

### جلب جميع الملاحظات
```javascript
async function getAllNotes() {
  try {
    const response = await fetch('http://localhost:3000/notes');
    const data = await response.json();
    
    if (data.success) {
      console.log('الملاحظات:', data.data);
      return data.data;
    }
  } catch (error) {
    console.error('خطأ:', error);
  }
}

getAllNotes();
```

### إضافة ملاحظة جديدة
```javascript
async function addNote(title, content) {
  try {
    const response = await fetch('http://localhost:3000/notes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ title, content })
    });
    
    const data = await response.json();
    
    if (data.success) {
      console.log('تم إضافة الملاحظة:', data.data);
      return data.data;
    }
  } catch (error) {
    console.error('خطأ:', error);
  }
}

addNote('اجتماع العمل', 'حضور الاجتماع الساعة 3 مساءً');
```

### تحديث ملاحظة
```javascript
async function updateNote(id, updates) {
  try {
    const response = await fetch(`http://localhost:3000/notes/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updates)
    });
    
    const data = await response.json();
    
    if (data.success) {
      console.log('تم التحديث:', data.data);
      return data.data;
    }
  } catch (error) {
    console.error('خطأ:', error);
  }
}

updateNote(1, { done: true });
```

### حذف ملاحظة
```javascript
async function deleteNote(id) {
  try {
    const response = await fetch(`http://localhost:3000/notes/${id}`, {
      method: 'DELETE'
    });
    
    const data = await response.json();
    
    if (data.success) {
      console.log('تم الحذف:', data.message);
      return true;
    }
  } catch (error) {
    console.error('خطأ:', error);
  }
}

deleteNote(1);
```

### جلب الملاحظات المكتملة فقط
```javascript
async function getCompletedNotes() {
  try {
    const response = await fetch('http://localhost:3000/notes?done=true');
    const data = await response.json();
    
    if (data.success) {
      console.log('الملاحظات المكتملة:', data.data);
      return data.data;
    }
  } catch (error) {
    console.error('خطأ:', error);
  }
}

getCompletedNotes();
```

---

## 3. JavaScript (Axios)

### التثبيت
```powershell
npm install axios
```

### إعداد Axios
```javascript
const axios = require('axios');

const api = axios.create({
  baseURL: 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json'
  }
});
```

### جلب جميع الملاحظات
```javascript
async function getAllNotes() {
  try {
    const response = await api.get('/notes');
    console.log('الملاحظات:', response.data.data);
    return response.data.data;
  } catch (error) {
    console.error('خطأ:', error.response.data);
  }
}
```

### إضافة ملاحظة
```javascript
async function addNote(title, content) {
  try {
    const response = await api.post('/notes', { title, content });
    console.log('تم الإضافة:', response.data.data);
    return response.data.data;
  } catch (error) {
    console.error('خطأ:', error.response.data);
  }
}
```

### تحديث ملاحظة
```javascript
async function updateNote(id, updates) {
  try {
    const response = await api.put(`/notes/${id}`, updates);
    console.log('تم التحديث:', response.data.data);
    return response.data.data;
  } catch (error) {
    console.error('خطأ:', error.response.data);
  }
}
```

### حذف ملاحظة
```javascript
async function deleteNote(id) {
  try {
    const response = await api.delete(`/notes/${id}`);
    console.log('تم الحذف:', response.data.message);
    return true;
  } catch (error) {
    console.error('خطأ:', error.response.data);
  }
}
```

### معالجة الأخطاء الشاملة
```javascript
// Interceptor للأخطاء
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response) {
      console.error('خطأ في الاستجابة:', error.response.data);
    } else if (error.request) {
      console.error('لم يتم تلقي استجابة:', error.request);
    } else {
      console.error('خطأ في الإعداد:', error.message);
    }
    return Promise.reject(error);
  }
);
```

---

## 4. Python (requests)

### التثبيت
```bash
pip install requests
```

### إعداد
```python
import requests
import json

BASE_URL = 'http://localhost:3000'
```

### جلب جميع الملاحظات
```python
def get_all_notes():
    try:
        response = requests.get(f'{BASE_URL}/notes')
        data = response.json()
        
        if data['success']:
            print('الملاحظات:', data['data'])
            return data['data']
    except Exception as e:
        print('خطأ:', e)

get_all_notes()
```

### إضافة ملاحظة
```python
def add_note(title, content):
    try:
        note = {
            'title': title,
            'content': content
        }
        
        response = requests.post(
            f'{BASE_URL}/notes',
            json=note
        )
        
        data = response.json()
        
        if data['success']:
            print('تم الإضافة:', data['data'])
            return data['data']
    except Exception as e:
        print('خطأ:', e)

add_note('ملاحظة Python', 'هذه ملاحظة من Python')
```

### تحديث ملاحظة
```python
def update_note(note_id, updates):
    try:
        response = requests.put(
            f'{BASE_URL}/notes/{note_id}',
            json=updates
        )
        
        data = response.json()
        
        if data['success']:
            print('تم التحديث:', data['data'])
            return data['data']
    except Exception as e:
        print('خطأ:', e)

update_note(1, {'done': True})
```

### حذف ملاحظة
```python
def delete_note(note_id):
    try:
        response = requests.delete(f'{BASE_URL}/notes/{note_id}')
        data = response.json()
        
        if data['success']:
            print('تم الحذف:', data['message'])
            return True
    except Exception as e:
        print('خطأ:', e)

delete_note(1)
```

### كلاس كامل للتعامل مع API
```python
class NotesAPI:
    def __init__(self, base_url='http://localhost:3000'):
        self.base_url = base_url
        self.session = requests.Session()
    
    def get_all(self, done=None):
        params = {'done': done} if done is not None else {}
        response = self.session.get(f'{self.base_url}/notes', params=params)
        return response.json()
    
    def get_by_id(self, note_id):
        response = self.session.get(f'{self.base_url}/notes/{note_id}')
        return response.json()
    
    def create(self, title, content, done=False):
        data = {'title': title, 'content': content, 'done': done}
        response = self.session.post(f'{self.base_url}/notes', json=data)
        return response.json()
    
    def update(self, note_id, **kwargs):
        response = self.session.put(f'{self.base_url}/notes/{note_id}', json=kwargs)
        return response.json()
    
    def delete(self, note_id):
        response = self.session.delete(f'{self.base_url}/notes/{note_id}')
        return response.json()

# استخدام
api = NotesAPI()
print(api.get_all())
print(api.create('عنوان', 'محتوى'))
```

---

## 5. C# (.NET)

### استخدام HttpClient

```csharp
using System;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

public class NotesApiClient
{
    private readonly HttpClient _httpClient;
    private readonly string _baseUrl = "http://localhost:3000";

    public NotesApiClient()
    {
        _httpClient = new HttpClient();
    }

    // جلب جميع الملاحظات
    public async Task<string> GetAllNotesAsync()
    {
        try
        {
            var response = await _httpClient.GetAsync($"{_baseUrl}/notes");
            response.EnsureSuccessStatusCode();
            return await response.Content.ReadAsStringAsync();
        }
        catch (Exception ex)
        {
            Console.WriteLine($"خطأ: {ex.Message}");
            return null;
        }
    }

    // إضافة ملاحظة
    public async Task<string> AddNoteAsync(string title, string content)
    {
        try
        {
            var note = new
            {
                title = title,
                content = content
            };

            var json = JsonSerializer.Serialize(note);
            var content = new StringContent(json, Encoding.UTF8, "application/json");

            var response = await _httpClient.PostAsync($"{_baseUrl}/notes", content);
            response.EnsureSuccessStatusCode();
            
            return await response.Content.ReadAsStringAsync();
        }
        catch (Exception ex)
        {
            Console.WriteLine($"خطأ: {ex.Message}");
            return null;
        }
    }

    // تحديث ملاحظة
    public async Task<string> UpdateNoteAsync(int id, bool done)
    {
        try
        {
            var update = new { done = done };
            var json = JsonSerializer.Serialize(update);
            var content = new StringContent(json, Encoding.UTF8, "application/json");

            var response = await _httpClient.PutAsync($"{_baseUrl}/notes/{id}", content);
            response.EnsureSuccessStatusCode();
            
            return await response.Content.ReadAsStringAsync();
        }
        catch (Exception ex)
        {
            Console.WriteLine($"خطأ: {ex.Message}");
            return null;
        }
    }

    // حذف ملاحظة
    public async Task<bool> DeleteNoteAsync(int id)
    {
        try
        {
            var response = await _httpClient.DeleteAsync($"{_baseUrl}/notes/{id}");
            return response.IsSuccessStatusCode;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"خطأ: {ex.Message}");
            return false;
        }
    }
}

// استخدام
var client = new NotesApiClient();
var notes = await client.GetAllNotesAsync();
Console.WriteLine(notes);
```

---

## 6. Postman

### إعداد Collection

#### 1. إنشاء Collection جديدة
- اسم: `Notes API`
- Base URL: `http://localhost:3000`

#### 2. إضافة Requests

**GET - جلب جميع الملاحظات**
- Method: `GET`
- URL: `{{baseUrl}}/notes`

**GET - جلب ملاحظة محددة**
- Method: `GET`
- URL: `{{baseUrl}}/notes/1`

**POST - إضافة ملاحظة**
- Method: `POST`
- URL: `{{baseUrl}}/notes`
- Body (JSON):
```json
{
  "title": "ملاحظة جديدة",
  "content": "محتوى الملاحظة"
}
```

**PUT - تحديث ملاحظة**
- Method: `PUT`
- URL: `{{baseUrl}}/notes/1`
- Body (JSON):
```json
{
  "done": true
}
```

**DELETE - حذف ملاحظة**
- Method: `DELETE`
- URL: `{{baseUrl}}/notes/1`

#### 3. إعداد Environment

**Variables**:
- `baseUrl`: `http://localhost:3000`

---

## 7. سيناريوهات كاملة

### السيناريو 1: إدارة قائمة المهام اليومية

```javascript
async function manageDailyTasks() {
  const api = 'http://localhost:3000';
  
  // 1. إضافة مهام اليوم
  const tasks = [
    { title: 'الرياضة', content: 'الجري 30 دقيقة' },
    { title: 'القراءة', content: 'قراءة 20 صفحة' },
    { title: 'العمل', content: 'إنهاء التقرير' }
  ];
  
  for (const task of tasks) {
    await fetch(`${api}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task)
    });
  }
  
  // 2. جلب المهام النشطة
  const response = await fetch(`${api}/notes?done=false`);
  const { data } = await response.json();
  console.log('المهام النشطة:', data);
  
  // 3. إتمام أول مهمة
  if (data.length > 0) {
    await fetch(`${api}/notes/${data[0].id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done: true })
    });
  }
  
  // 4. عرض الإحصائيات
  const allNotes = await fetch(`${api}/notes`).then(r => r.json());
  const completed = allNotes.data.filter(n => n.done).length;
  const total = allNotes.data.length;
  
  console.log(`تم إنجاز ${completed} من ${total} مهام`);
}

manageDailyTasks();
```

### السيناريو 2: نظام تذكير بالمواعيد

```python
import requests
from datetime import datetime, timedelta

BASE_URL = 'http://localhost:3000'

def add_reminder(title, content, days_ahead=0):
    """إضافة تذكير مع التاريخ"""
    reminder_date = datetime.now() + timedelta(days=days_ahead)
    full_content = f"{content}\nالموعد: {reminder_date.strftime('%Y-%m-%d')}"
    
    response = requests.post(
        f'{BASE_URL}/notes',
        json={
            'title': title,
            'content': full_content
        }
    )
    return response.json()

def get_todays_reminders():
    """جلب تذكيرات اليوم"""
    response = requests.get(f'{BASE_URL}/notes?done=false')
    data = response.json()
    
    today = datetime.now().strftime('%Y-%m-%d')
    todays = [n for n in data['data'] if today in n['content']]
    
    return todays

# استخدام
add_reminder('اجتماع العمل', 'اجتماع مع الفريق', days_ahead=1)
add_reminder('موعد الطبيب', 'فحص دوري', days_ahead=3)

print('تذكيرات اليوم:', get_todays_reminders())
```

### السيناريو 3: نظام نسخ احتياطي للملاحظات

```javascript
async function backupNotes() {
  const api = 'http://localhost:3000';
  
  // جلب جميع الملاحظات
  const response = await fetch(`${api}/notes`);
  const { data } = await response.json();
  
  // حفظ في ملف JSON
  const backup = {
    date: new Date().toISOString(),
    count: data.length,
    notes: data
  };
  
  // في Node.js
  const fs = require('fs');
  const filename = `backup_${Date.now()}.json`;
  fs.writeFileSync(filename, JSON.stringify(backup, null, 2));
  
  console.log(`تم النسخ الاحتياطي: ${filename}`);
  console.log(`عدد الملاحظات: ${data.length}`);
}

backupNotes();
```

---

## 🎯 نصائح مهمة

1. **معالجة الأخطاء**: احرص دائماً على معالجة الأخطاء المحتملة
2. **التحقق من الاستجابة**: تأكد من `success: true` قبل استخدام البيانات
3. **Async/Await**: استخدمها لتبسيط الكود في JavaScript
4. **استخدام try/catch**: للحماية من الأخطاء غير المتوقعة
5. **التوثيق**: علّق على الكود لسهولة الفهم لاحقاً

---

صُنع بـ ❤️ للمجتمع العربي
