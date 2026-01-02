function validateRegister(e){
  const form = e.target;
  const name = form.name.value.trim();
  const email = form.email.value.trim();
  const pass = form.password.value.trim();
  const role = form.role.value;
  let msg = '';
  if(name.length<2) msg = 'Name too short';
  else if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) msg = 'Invalid email';
  else if(pass.length<5) msg = 'Password must be ≥ 5 chars';
  else if(!role) msg = 'Select a role';
  if(msg){
    document.getElementById('reg-error-text').innerText = msg;
    document.getElementById('reg-error').classList.remove('hidden');
    e.preventDefault();
    return false;
  }
  return true;
}

function closeModal(){ 
    document.getElementById('reg-error').classList.add('hidden'); 
}

// Add smooth scrolling for better UX
document.addEventListener('DOMContentLoaded', function() {
    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Add loading states to forms
    document.querySelectorAll('form').forEach(form => {
        form.addEventListener('submit', function() {
            const submitBtn = this.querySelector('button[type="submit"]');
            if (submitBtn) {
                submitBtn.textContent = 'Processing...';
                submitBtn.disabled = true;
            }
        });
    });

    // Auto-hide flash messages after 5 seconds
    setTimeout(() => {
        const flashMessages = document.querySelectorAll('.flash');
        flashMessages.forEach(msg => {
            msg.style.opacity = '0';
            setTimeout(() => msg.remove(), 300);
        });
    }, 5000);
});

// Enhanced ML suggestion function
async function mlSuggest(e, did){
    e.preventDefault();
    const input = document.getElementById('symp-'+did);
    const suggestDiv = document.getElementById('rec-'+did);
    const value = input.value.trim();
    
    if (!value) {
        suggestDiv.innerText = 'Please enter symptoms';
        return false;
    }
    
    // Show loading state
    suggestDiv.innerText = 'Analyzing symptoms...';
    
    try {
        const response = await fetch('/ml/recommend', {
            method: 'POST', 
            headers: {'Content-Type': 'application/x-www-form-urlencoded'}, 
            body: new URLSearchParams({symptoms: value})
        });
        
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        
        const data = await response.json();
        
        if (data.recommendations && data.recommendations.length > 0) {
            const recommendations = data.recommendations.map(x => 
                `${x.specialization} (${(x.score * 100).toFixed(1)}% confidence)`
            ).join(', ');
            suggestDiv.innerText = `AI Recommendation: ${recommendations}`;
        } else {
            suggestDiv.innerText = 'No specific recommendations found';
        }
    } catch (error) {
        console.error('Error:', error);
        suggestDiv.innerText = 'Error getting recommendations';
    }
    
    return false;
} 