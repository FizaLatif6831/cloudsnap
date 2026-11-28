
import './App.css'

function App() {
  return (
    <div className="app">
      <header className="navbar">
        <h2>CloudSnap</h2>
        <button className="login-btn">Sign In</button>
      </header>

      <main className="hero">
        <h1>Your Memories, One Place.</h1>
        <p>Upload, store, and view your favorite pictures securely.</p>

        <button className="upload-btn">
          Upload Your First Photo
        </button>
      </main>

      <section className="gallery">
        <h2>My Photo Gallery</h2>
        <p>Your uploaded photos will appear here.</p>
      </section>
    </div>
  )
}

export default App
