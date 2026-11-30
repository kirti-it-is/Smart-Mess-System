class DBManager {
  constructor() {
    this.data = null;
    this.init();
  }

  async init() {
    const localData = localStorage.getItem('smartMessDB_v6');
    const defaultState = {
      admin: { password: 'admin' },
      settings: { allowCatererMenuEdit: false, kioskThreshold: 0.5 },
      foodLibrary: [
        { id: 'f1', name: 'Upma & Poha Bowl', image: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?q=80&w=300' },
        { id: 'f2', name: 'Dal Tadka & Chapati', image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?q=80&w=300' },
        { id: 'f3', name: 'Paneer Butter Masala', image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?q=80&w=300' },
        { id: 'f4', name: 'Samosa & Hot Chai', image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?q=80&w=300' },
        { id: 'f5', name: 'Mixed Veg Salad', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=300' },
        { id: 'f6', name: 'Gulab Jamun', image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?q=80&w=300' }
      ],
      menu: this.getDefaultMenu(),
      caterers: [
        { id: 'caterer1', name: 'FoodExo', password: 'password' },
        { id: 'caterer2', name: 'Shakti Mess', password: 'password' }
      ],
      students: []
    };

    if (!localData) {
      this.data = JSON.parse(JSON.stringify(defaultState));
    } else {
      this.data = JSON.parse(localData);
    }
    
    // Fetch students from real SQLite backend API
    try {
       const res = await fetch('/api/students');
       if (res.ok) {
           const dbStudents = await res.json();
           
           // If backend has students, override local students.
           // Else keep local students logic if backend is completely empty (helps testing)
           if (dbStudents && dbStudents.length > 0) {
               this.data.students = dbStudents;
           }
       }
    } catch(err) {
       console.error('Failed to sync with backend DB', err);
    }

    this.save();
    this.refreshStudents();
  }

  save() {
    localStorage.setItem('smartMessDB_v6', JSON.stringify(this.data));
  }

  getDefaultMenu() {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    let m = {};
    days.forEach(d => m[d] = { 
       Breakfast: ['f1'], 
       Lunch: ['f3', 'f2', 'f5'], 
       Snacks: ['f4', 'f6'], 
       Dinner: ['f2', 'f3'] 
    });
    return m;
  }

  addFoodToLib(name, base64) {
     this.data.foodLibrary.push({ id: 'f'+Math.random().toString(36).substr(2,6), name: name, image: base64 || 'https://via.placeholder.com/300' });
     this.save();
  }
  deleteFoodLib(id) { this.data.foodLibrary = this.data.foodLibrary.filter(x => x.id !== id); this.save(); }
  refreshStudents() {
     if (typeof loadDashboard === 'function' && window.currentUser) {
         loadDashboard();
     }
  }

  async addStudent(obj) { 
      this.data.students.push(obj);
      this.save();
      this.refreshStudents();
  }

  async updateStudent(rollNo, obj) {
      let idx = this.data.students.findIndex(x => x.rollNo === rollNo);
      if(idx > -1) {
          this.data.students[idx] = { ...this.data.students[idx], ...obj };
          this.save();
      }
      this.refreshStudents();
  }

  seedDummyData() {
    const names = ['Rahul Sharma', 'Aditi Verma', 'John Doe', 'Priya Singh', 'Amit Kumar', 'Sneha Patel', 'Vikram Singh', 'Neha Gupta'];
    const meals = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];
    // Diverse mock foods ensuring the AI gives good "Recommended" vs "Avoid"
    const itemsByMeal = { 'Breakfast': ['Upma', 'Poha'], 'Lunch': ['Paneer', 'Dal'], 'Snacks': ['Samosa', 'Chai'], 'Dinner': ['Chapati', 'Biryani'] };

    let targetStudents = this.data.students.length > 0 ? this.data.students : names.map((name, i) => ({
        name: name, rollNo: 'CS' + (100 + i), password: 'password',
        catererAssigned: Math.random() > 0.5 ? 'caterer1' : 'caterer2',
        messType: Math.random() > 0.6 ? 'Veg' : 'Non-Veg', history: [], attendanceCount: 0, profilePic: ''
    }));

    targetStudents.forEach(student => {
      let history = []; let totalWastage = 0; let attendanceCount = 0;
      // Dense 14 day history
      for (let day = 0; day < 14; day++) {
        let dateStr = new Date(); dateStr.setDate(dateStr.getDate() - (13 - day));
        let dateKey = dateStr.toISOString().split('T')[0];

        meals.forEach(meal => {
           let attended = Math.random() > 0.1; // 90% attendance
           if (attended) {
              attendanceCount++;
              // Create artificial spikes to make graphs look nice
              let waste = (day % 3 === 0 && meal === 'Dinner') ? parseFloat((Math.random() * 1.5 + 0.5).toFixed(2)) : parseFloat((Math.random() * 0.2).toFixed(2));
              totalWastage += waste;
              let fb = null;
              if (waste > 0.3 && Math.random() > 0.5) fb = { rating: Math.floor(Math.random()*2)+1, comment: "Did not enjoy this item." };
              if (waste < 0.1 && Math.random() > 0.7) fb = { rating: 5, comment: "Very good!" };
              
              let fItem = itemsByMeal[meal][Math.floor(Math.random() * itemsByMeal[meal].length)];
              history.push({ id: Math.random().toString(36).substring(7), date: dateKey, meal: meal, items: fItem, wastage: waste, feedback: fb });
           }
        });
      }
      student.history = history;
      student.attendanceCount = attendanceCount;
    });
    
    this.data.students = targetStudents;
    this.save();
  }

  reset() { localStorage.removeItem('smartMessDB_v6'); this.init(); }
}

window.DB = new DBManager();
