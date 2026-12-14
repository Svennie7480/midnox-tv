extends RefCounted
## Original seamless low-volume room textures, generated on demand.
## Frequencies complete integer numbers of cycles in the six-second loop.
static func make(chapter:int) -> AudioStreamWAV:
	const RATE=16000
	const LENGTH=RATE*6
	var bytes=PackedByteArray()
	bytes.resize(LENGTH*2)
	var profiles=[
		[37,59,83,109], [23,41,61,97], [48,73,101,151], [29,67,89,127],
		[31,47,79,113], [43,71,107,163], [34,55,87,139], [42,63,105,147]]
	var p:Array=profiles[clampi(chapter-1,0,7)]
	for i in range(LENGTH):
		var t=float(i)/float(LENGTH)
		var swell=.5+.5*sin(TAU*t*float(chapter%3+1))
		var v=sin(TAU*t*float(p[0]*6))*.25+sin(TAU*t*float(p[1]*6))*.13
		v+=sin(TAU*t*float(p[2]*6))*.11*swell+sin(TAU*t*float(p[3]*6))*.06*(1.-swell)
		# Distinct rhythmic pulses over the room hum, with smooth loop edges.
		var pulse=pow(.5+.5*cos(TAU*t*float(chapter+1)),6.0)
		v+=pulse*sin(TAU*t*float(p[3]*18))*.10
		v+=sin(TAU*t*float(p[1]*12))*.09*(.6+.4*cos(TAU*t))
		bytes.encode_s16(i*2,roundi(v*12000))
	var stream=AudioStreamWAV.new()
	stream.format=AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate=RATE
	stream.loop_mode=AudioStreamWAV.LOOP_FORWARD
	stream.loop_begin=0
	stream.loop_end=LENGTH
	stream.data=bytes
	return stream
