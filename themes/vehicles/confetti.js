export class ConfettiSystem {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particles = [];
        this.colors = ['#FFD93D', '#FF8C00', '#E53935', '#4CAF50', '#2196F3', '#9C27B0'];
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    createParticle(x, y) {
        return {
            x: x ?? Math.random() * this.canvas.width,
            y: y ?? -10,
            size: Math.random() * 10 + 5,
            color: this.colors[Math.floor(Math.random() * this.colors.length)],
            speedX: (Math.random() - 0.5) * 8,
            speedY: Math.random() * 3 + 2,
            rotation: Math.random() * 360,
            rotationSpeed: (Math.random() - 0.5) * 10,
            shape: Math.random() > 0.5 ? 'rect' : 'circle'
        };
    }

    burst(x, y, count = 50) {
        for (let i = 0; i < count; i++) {
            const particle = this.createParticle(x, y);
            particle.speedX = (Math.random() - 0.5) * 15;
            particle.speedY = (Math.random() - 0.5) * 15;
            this.particles.push(particle);
        }
        this.schedule();
    }

    rain(count = 100) {
        for (let i = 0; i < count; i++) {
            setTimeout(() => {
                this.particles.push(this.createParticle());
                this.schedule();
            }, i * 30);
        }
    }

    schedule() {
        if (this.frame) return;
        this.frame = requestAnimationFrame(() => this.update());
    }

    update() {
        this.frame = null;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.particles = this.particles.filter(p => {
            p.x += p.speedX;
            p.y += p.speedY;
            p.speedY += 0.1;
            p.speedX *= 0.99;
            p.rotation += p.rotationSpeed;

            this.ctx.save();
            this.ctx.translate(p.x, p.y);
            this.ctx.rotate(p.rotation * Math.PI / 180);
            this.ctx.fillStyle = p.color;

            if (p.shape === 'rect') {
                this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
            } else {
                this.ctx.beginPath();
                this.ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
                this.ctx.fill();
            }
            this.ctx.restore();
            return p.y < this.canvas.height + 20;
        });

        if (this.particles.length > 0) {
            this.schedule();
        }
    }
}
