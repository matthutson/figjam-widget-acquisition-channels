const { widget } = figma;
const {
  AutoLayout,
  Input,
  SVG,
  Text,
  useEffect,
  useSyncedState,
  useSyncedMap,
} = widget;

interface Channel {
  id: string;
  name: string;
  rank: number;
}

// Generate color based on rank (1 = largest = green, higher rank = smaller = orange/red)
// Uses a gradient algorithm that adjusts based on total number of channels
function getRankColor(rank: number, totalChannels: number): string {
  // Normalize rank to 0-1 scale (where 0 is best, 1 is worst)
  const normalizedRank = totalChannels > 1 ? (rank - 1) / (totalChannels - 1) : 0;

  if (normalizedRank <= 0.2) {
    // Top 20% - Green
    return "#4CAF50";
  } else if (normalizedRank <= 0.4) {
    // 20-40% - Blue
    return "#2196F3";
  } else if (normalizedRank <= 0.6) {
    // 40-60% - Yellow
    return "#FFC107";
  } else if (normalizedRank <= 0.8) {
    // 60-80% - Orange
    return "#FF9800";
  } else {
    // Bottom 20% - Red
    return "#F44336";
  }
}

function AcquisitionChannels() {
  const [initialized, setInitialized] = useSyncedState<boolean>("initialized", false);
  const [channelIds, setChannelIds] = useSyncedState<string[]>("channelIds", []);
  const channels = useSyncedMap<string>("channels");

  // Initialize with default channels
  useEffect(() => {
    if (initialized) return;
    setInitialized(true);

    const defaultChannels = [
      { id: "ch1", name: "Organic Search", rank: 1 },
      { id: "ch2", name: "Direct", rank: 2 },
      { id: "ch3", name: "Social Media", rank: 3 },
      { id: "ch4", name: "Paid Search", rank: 4 },
    ];

    const ids: string[] = [];
    defaultChannels.forEach((ch) => {
      ids.push(ch.id);
      channels.set(ch.id, JSON.stringify({ name: ch.name, rank: ch.rank }));
    });
    setChannelIds(ids);
  });

  // Get all channels sorted by rank
  const getChannelsSorted = (): Channel[] => {
    const allChannels: Channel[] = [];
    channelIds.forEach((id) => {
      const data = channels.get(id);
      if (data) {
        const parsed = JSON.parse(data);
        allChannels.push({ id, name: parsed.name, rank: parsed.rank });
      }
    });
    return allChannels.sort((a, b) => a.rank - b.rank);
  };

  // Move channel up (decrease rank)
  const moveUp = (id: string) => {
    const sorted = getChannelsSorted();
    const index = sorted.findIndex((ch) => ch.id === id);

    if (index > 0) {
      // Swap ranks
      const current = sorted[index];
      const above = sorted[index - 1];

      channels.set(current.id, JSON.stringify({ name: current.name, rank: above.rank }));
      channels.set(above.id, JSON.stringify({ name: above.name, rank: current.rank }));
    }
  };

  // Move channel down (increase rank)
  const moveDown = (id: string) => {
    const sorted = getChannelsSorted();
    const index = sorted.findIndex((ch) => ch.id === id);

    if (index < sorted.length - 1) {
      // Swap ranks
      const current = sorted[index];
      const below = sorted[index + 1];

      channels.set(current.id, JSON.stringify({ name: current.name, rank: below.rank }));
      channels.set(below.id, JSON.stringify({ name: below.name, rank: current.rank }));
    }
  };

  // Add new channel
  const addChannel = () => {
    const newId = "ch" + Date.now();
    const sorted = getChannelsSorted();
    const newRank = sorted.length + 1;

    channels.set(newId, JSON.stringify({ name: "New Channel", rank: newRank }));
    setChannelIds([...channelIds, newId]);
  };

  // Delete channel and rerank remaining
  const deleteChannel = (id: string) => {
    const sorted = getChannelsSorted();
    const deletedChannel = sorted.find((ch) => ch.id === id);

    if (!deletedChannel) return;

    // Remove the channel
    channels.delete(id);
    const newIds = channelIds.filter((cid) => cid !== id);

    // Rerank all channels with rank > deleted rank
    sorted.forEach((ch) => {
      if (ch.id !== id && ch.rank > deletedChannel.rank) {
        channels.set(ch.id, JSON.stringify({ name: ch.name, rank: ch.rank - 1 }));
      }
    });

    setChannelIds(newIds);
  };

  // Update channel name
  const updateChannelName = (id: string, newName: string) => {
    const data = channels.get(id);
    if (data) {
      const parsed = JSON.parse(data);
      channels.set(id, JSON.stringify({ name: newName, rank: parsed.rank }));
    }
  };

  const sorted = getChannelsSorted();
  const totalChannels = sorted.length;

  const shadow: WidgetJSX.Effect = {
    type: "drop-shadow",
    color: "#00000040",
    offset: { x: 0, y: 5 },
    blur: 15,
    showShadowBehindNode: false,
  };

  return (
    <AutoLayout
      name="Acquisition Channels"
      direction="vertical"
      horizontalAlignItems="start"
      verticalAlignItems="start"
      width={320}
      fill="#FFFFFF"
      spacing={8}
      padding={16}
      cornerRadius={10}
      overflow="visible"
      effect={shadow}
      stroke="#333333"
      strokeWidth={1.5}
    >
      {/* Header */}
      <AutoLayout
        direction="horizontal"
        width="fill-parent"
        horizontalAlignItems="center"
        verticalAlignItems="center"
        spacing={8}
      >
        <Text
          fontSize={16}
          fontWeight={700}
          fontFamily="Roboto Mono"
          fill="#333333"
        >
          ACQUISITION CHANNELS
        </Text>
      </AutoLayout>

      {/* Channel Tags */}
      <AutoLayout
        direction="vertical"
        width="fill-parent"
        spacing={6}
      >
        {sorted.map((channel, index) => {
          const isFirst = index === 0;
          const isLast = index === sorted.length - 1;
          const bgColor = getRankColor(channel.rank, totalChannels);

          return (
            <AutoLayout
              key={channel.id}
              direction="horizontal"
              width="fill-parent"
              verticalAlignItems="center"
              spacing={6}
            >
              {/* Up/Down controls */}
              <AutoLayout
                direction="vertical"
                spacing={2}
                padding={4}
                fill="#F5F5F5"
                cornerRadius={4}
                stroke="#CCCCCC"
                strokeWidth={1.5}
              >
                <SVG
                  src={`<svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 9L6 3M6 3L4 5M6 3L8 5" stroke="${isFirst ? '#CCCCCC' : '#333333'}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
                  opacity={isFirst ? 0.4 : 1}
                  onClick={() => { if (!isFirst) moveUp(channel.id); }}
                  tooltip={isFirst ? "" : "Move up"}
                />
                <SVG
                  src={`<svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 3L6 9M6 9L8 7M6 9L4 7" stroke="${isLast ? '#CCCCCC' : '#333333'}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
                  opacity={isLast ? 0.4 : 1}
                  onClick={() => { if (!isLast) moveDown(channel.id); }}
                  tooltip={isLast ? "" : "Move down"}
                />
              </AutoLayout>

              {/* Rank Badge + Channel Name Tag */}
              <AutoLayout
                direction="horizontal"
                width="fill-parent"
                verticalAlignItems="center"
                spacing={4}
              >
                {/* Rank Badge */}
                <AutoLayout
                  padding={{ horizontal: 8, vertical: 4 }}
                  fill={bgColor}
                  cornerRadius={6}
                  stroke="#333333"
                  strokeWidth={1.5}
                  horizontalAlignItems="center"
                  verticalAlignItems="center"
                >
                  <Text
                    fontSize={14}
                    fontWeight={700}
                    fontFamily="Roboto Mono"
                    fill="#FFFFFF"
                  >
                    {channel.rank}
                  </Text>
                </AutoLayout>

                {/* Channel Name Tag */}
                <Input
                  value={channel.name}
                  onTextEditEnd={(e) => updateChannelName(channel.id, e.characters)}
                  width="fill-parent"
                  fontSize={13}
                  fontWeight={600}
                  fontFamily="Roboto Mono"
                  inputFrameProps={{
                    fill: bgColor,
                    stroke: "#333333",
                    strokeWidth: 1.5,
                    padding: { horizontal: 12, vertical: 6 },
                    cornerRadius: 6,
                  }}
                  inputBehavior="truncate"
                />
              </AutoLayout>

              {/* Delete button */}
              <AutoLayout
                padding={4}
                fill="#F5F5F5"
                cornerRadius={4}
                stroke="#CCCCCC"
                strokeWidth={1.5}
                onClick={() => deleteChannel(channel.id)}
                hoverStyle={{ fill: "#FFE0E0" }}
                tooltip="Delete channel"
              >
                <SVG
                  src={`<svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8 4L4 8M4 4L8 8" stroke="#666666" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
                />
              </AutoLayout>
            </AutoLayout>
          );
        })}
      </AutoLayout>

      {/* Add Channel Button */}
      <AutoLayout
        width="fill-parent"
        height={32}
        fill="#F5F5F5"
        stroke="#CCCCCC"
        strokeWidth={1.5}
        hoverStyle={{ fill: "#E8E8E8" }}
        cornerRadius={6}
        horizontalAlignItems="center"
        verticalAlignItems="center"
        spacing={4}
        onClick={addChannel}
        tooltip="Add new channel"
      >
        <Text fontSize={16} fill="#666666" fontWeight={400}>
          +
        </Text>
        <Text
          fontSize={11}
          fontFamily="Roboto Mono"
          fontWeight={700}
          fill="#666666"
        >
          ADD CHANNEL
        </Text>
      </AutoLayout>
    </AutoLayout>
  );
}

widget.register(AcquisitionChannels);
