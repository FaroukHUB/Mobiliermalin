/*
 * La voix de Léa, et ses sous-titres.
 *
 * Le lecteur de la visite a été livré muet : toute la logique audio
 * est ici, dans un fichier à part, pour qu'on puisse la lire sans
 * entrer dans le moteur de défilement. Le lecteur n'appelle que trois
 * fonctions : VOIX.demarrer() au départ de la visite, VOIX.scene() à
 * chaque image pour dire où se trouve le visiteur, et rien d'autre.
 *
 * Règles voulues par l'atelier, et appliquées ici :
 *  - aucun son tant que le visiteur n'a pas cliqué ;
 *  - un clip démarre à l'arrêt devant le produit, pas en entrant ;
 *  - s'il repart avant la fin, le clip s'efface en une demi-seconde ;
 *  - jamais deux clips en même temps ;
 *  - une pièce déjà présentée ne se rejoue pas ;
 *  - le choix d'écouter ou non est mémorisé d'une visite à l'autre.
 */
;(function () {
  const BASE = '/villa'
  const MEMOIRE = 'mm-villa-voix'
  const FONDU_MS = 500 // le visiteur quitte la pièce : on s'efface
  const RELAIS_MS = 180 // on passe d'un clip au suivant

  let autorise = false // le visiteur a demandé la voix
  let cleEnCours = null
  let sceneCourante = null // là où se tient le visiteur, à l'instant
  let enAttente = null // clip à jouer dès que celui en cours se termine
  let fonduId = 0
  let rafId = 0
  const deja = new Set() // pièces déjà présentées
  const motsEnCache = new Map()

  // Un seul élément audio pour toute la visite : créé au premier clic,
  // il reste « débloqué » par le navigateur pour les clips suivants.
  const audio = new Audio()
  audio.preload = 'none'

  // Les deux éléments vivent dans le HTML du lecteur, avec ses autres
  // repères. Un élément ajouté par script au-dessus du canvas restait
  // cliquable sans jamais être peint, quel que soit le z-index : une
  // heure perdue à chercher, et la place logique était là depuis le
  // début, à côté de « Défiler ».
  const st = document.getElementById('voixST')
  document.body.appendChild(st) // hors du conteneur : il s'y peint, pas dedans
  const bouton = document.getElementById('voixBtn')
  bouton.onclick = () => (autorise ? couper() : rallumer())

  function dessinerBouton() {
    bouton.innerHTML = autorise
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a4 4 0 0 1 0 7"/><path d="M18.5 6a7 7 0 0 1 0 12"/></svg><span>Son</span>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><line x1="16" y1="9" x2="22" y2="15"/><line x1="22" y1="9" x2="16" y2="15"/></svg><span>Muet</span>'
    bouton.setAttribute('aria-label', autorise ? 'Couper la voix' : 'Activer la voix')
    bouton.classList.toggle('off', !autorise)
  }

  function memoriser(valeur) {
    try {
      localStorage.setItem(MEMOIRE, valeur ? 'on' : 'off')
    } catch {
      /* navigation privée : le choix vaut pour cette visite seulement */
    }
  }

  function souvenir() {
    try {
      return localStorage.getItem(MEMOIRE)
    } catch {
      return null
    }
  }

  // ─── Lecture ────────────────────────────────────────────────────
  /** Baisse le son puis arrête. Renvoie une promesse pour enchaîner. */
  function fondre(ms) {
    cancelAnimationFrame(rafId)
    st.classList.remove('on')
    if (audio.paused) return Promise.resolve()
    const depart = audio.volume
    const t0 = performance.now()
    const id = ++fonduId
    return new Promise((fini) => {
      function pas(t) {
        if (id !== fonduId) return fini() // un autre clip a pris la main
        const k = Math.min(1, (t - t0) / ms)
        audio.volume = depart * (1 - k)
        if (k < 1) requestAnimationFrame(pas)
        else {
          audio.pause()
          audio.volume = 1
          fini()
        }
      }
      requestAnimationFrame(pas)
    })
  }

  function fondreEtArreter() {
    if (!cleEnCours) return
    cleEnCours = null
    fondre(FONDU_MS)
  }

  async function jouer(cle) {
    await fondre(RELAIS_MS) // un enchaînement, jamais une coupure franche
    fonduId++
    audio.volume = 1
    cleEnCours = cle
    enAttente = null
    deja.add(cle)
    audio.src = `${BASE}/audio/${cle}.mp3`
    try {
      await audio.play()
    } catch {
      return // le navigateur a refusé : on reste muet, sans casser la visite
    }
    const mots = await charger(cle)
    if (cleEnCours === cle && mots) suivre(mots)
  }

  async function charger(cle) {
    if (motsEnCache.has(cle)) return motsEnCache.get(cle)
    try {
      const r = await fetch(`${BASE}/soustitres/${cle}.json`)
      const d = await r.json()
      motsEnCache.set(cle, d)
      return d
    } catch {
      motsEnCache.set(cle, null)
      return null
    }
  }

  /** Affiche le groupe de mots en cours, le mot prononcé en or. */
  function suivre(d) {
    let groupeAffiche = -1
    function pas() {
      if (!cleEnCours) return
      const t = audio.currentTime
      const gi = d.groupes.findIndex((g) => t >= g.debut && t < g.fin)
      if (gi === -1) {
        st.classList.remove('on')
        groupeAffiche = -1
      } else {
        const g = d.groupes[gi]
        if (gi !== groupeAffiche) {
          groupeAffiche = gi
          st.innerHTML =
            '<p>' +
            g.mots.map((i) => `<span data-i="${i}">${d.mots[i].w}</span>`).join(' ') +
            '</p>'
          st.classList.remove('on')
          void st.offsetWidth // relance l'animation d'apparition
          st.classList.add('on')
        }
        for (const el of st.querySelectorAll('span')) {
          const m = d.mots[+el.dataset.i]
          el.classList.toggle('dit', t >= m.s && t < m.e)
        }
      }
      rafId = requestAnimationFrame(pas)
    }
    rafId = requestAnimationFrame(pas)
  }

  function couper() {
    autorise = false
    memoriser(false)
    dessinerBouton()
    fondreEtArreter()
  }

  function rallumer() {
    autorise = true
    memoriser(true)
    dessinerBouton()
  }

  // ─── Ce que le lecteur appelle ──────────────────────────────────
  const VOIX = {
    /** Clic sur « Visite guidée avec Léa » ou « Visiter en silence ». */
    demarrer(avecSon) {
      autorise = !!avecSon
      memoriser(autorise)
      dessinerBouton()
      if (autorise) jouer('accueil')
    },

    /**
     * Où est le visiteur, à chaque image : la clé de la pièce où il
     * s'est arrêté, ou null s'il est en chemin. C'est ici que tout se
     * décide, et nulle part ailleurs.
     */
    scene(cle) {
      if (!autorise) return
      sceneCourante = cle
      if (!cle) {
        // En chemin : on laisse l'accueil finir, mais on s'efface d'une
        // pièce qu'on quitte avant la fin.
        enAttente = null
        if (cleEnCours && cleEnCours !== 'accueil') fondreEtArreter()
        return
      }
      if (cle === cleEnCours || deja.has(cle)) return
      // L'accueil dure plus longtemps que le trajet jusqu'au premier
      // salon : on ne lui coupe pas la parole, on prend la suite.
      if (cleEnCours === 'accueil') {
        enAttente = cle
        return
      }
      jouer(cle)
    },

    /** Pour le bouton son du lecteur, s'il en ajoute un un jour. */
    actif: () => autorise,

    /** État lisible, pour vérifier la visite sans ouvrir la console. */
    etat: () => ({
      actif: autorise,
      clip: cleEnCours,
      enAttente,
      scene: sceneCourante,
      seconde: +audio.currentTime.toFixed(1),
      volume: +audio.volume.toFixed(2),
      joue: !audio.paused,
      deja: [...deja],
    }),
  }
  window.VOIX = VOIX

  audio.addEventListener('ended', () => {
    cleEnCours = null
    st.classList.remove('on')
    cancelAnimationFrame(rafId)
    if (enAttente && enAttente === sceneCourante && !deja.has(enAttente)) {
      const suivant = enAttente
      enAttente = null
      jouer(suivant)
    }
  })

  // Un visiteur qui avait déjà choisi d'écouter n'a pas à le redemander,
  // mais le son ne démarrera qu'à son premier clic : c'est la règle des
  // navigateurs, et c'est aussi plus poli.
  autorise = souvenir() === 'on'
  dessinerBouton()
})()
